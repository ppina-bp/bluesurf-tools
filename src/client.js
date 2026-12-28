import {
  findBoardStatus,
  flattenKanbanWorkItems,
  listMyCurrentSprintWorkItems,
  listMySprintWorkItems,
  parseTicketKey,
  sortByPriority,
  sortWorkItems,
  toAttachment,
  toSprintRow,
  toTicketNote,
} from "./model.js";
import { plainTextToCommentHtml } from "./plain-comment.js";
import {
  buildCommentMultipartFields,
  loadAttachmentPayloads,
} from "./comment-attachments.js";
import { planTagChanges } from "./tag-plan.js";

const emptyKanbanFilter = {
  statuses: [],
  tags: [],
  sprints: [],
  priorities: [],
  assignedTo: [],
  reportedBy: [],
  colors: [],
  defectsOrigins: [],
  tagCondition: "and",
  search: "",
  quantityPerStatus: [],
};

function sessionError(status, path) {
  if (status === 401) {
    return new Error(`Blue Surf session expired on ${path}. Run bluesurf login and retry.`);
  }
  return new Error(`Blue Surf ${status} on ${path}`);
}

export function createClient({ request, postMultipart, origin = "https://surf.bluepeople.com" } = {}) {
  if (typeof request !== "function") {
    throw new Error("createClient requires a request(method, path, body) function");
  }

  async function api(method, path, body) {
    try {
      return await request(method, path, body);
    } catch (error) {
      if (error.status === 401) throw sessionError(401, path);
      throw error;
    }
  }

  return {
    origin,
    getCurrentUser() {
      return api("GET", "/api/instance/currentUser");
    },
    getWorkItem(code) {
      parseTicketKey(code);
      return api("GET", `/api/workItem/${code}`);
    },
    getWorkItemVideos(code) {
      parseTicketKey(code);
      return api("GET", `/api/WorkItem/${code}/videos`);
    },
    listMyProjects() {
      return api("GET", "/api/user/current/project");
    },
    getKanban(projectCode, filters = {}) {
      return api("POST", `/api/project/${projectCode}/kanban?skipWorkItems=false`, {
        ...emptyKanbanFilter,
        ...filters,
      });
    },
    getBoards(projectCode) {
      return api("POST", `/api/project/${projectCode}/kanban?skipWorkItems=true`, {
        ...emptyKanbanFilter,
      });
    },
    moveWorkItemOnBoard(workItemId, statusId, position = 0) {
      return api("POST", `/api/WorkItem/${workItemId}/moveOnBoard/${statusId}/${position}`);
    },
    async planMove(code, statusQuery) {
      const { projectCode } = parseTicketKey(code);
      const item = await this.getWorkItem(code);
      const target = findBoardStatus(await this.getBoards(projectCode), item.type, statusQuery);
      return {
        code,
        projectCode,
        workItemId: item.id,
        from: item.statusName,
        to: target.name.trim(),
        statusId: target.id,
        unchanged: item.statusId === target.id,
      };
    },
    async moveWorkItem(plan) {
      const updated = await this.moveWorkItemOnBoard(plan.workItemId, plan.statusId);
      if (updated?.statusId !== plan.statusId) {
        throw new Error(`${plan.code} did not move: Surf reports ${updated?.statusName ?? "no status"}`);
      }
      return updated;
    },
    async listMyWorkItems(projectCode) {
      const user = await this.getCurrentUser();
      const kanban = await this.getKanban(projectCode, { assignedTo: [user.id] });
      return flattenKanbanWorkItems(kanban);
    },
    async listMyCurrentSprintWorkItems(projectCode) {
      const user = await this.getCurrentUser();
      const kanban = await this.getKanban(projectCode, { assignedTo: [user.id] });
      return listMyCurrentSprintWorkItems(kanban);
    },
    async listMyCurrentSprintRows(projectCode, { sort = "priority" } = {}) {
      const items = sortWorkItems(await this.listMyCurrentSprintWorkItems(projectCode), sort);
      return this.toSprintRows(items);
    },
    async listMySprintRows(projectCode, targetSprintNumber, { sort = "priority" } = {}) {
      const user = await this.getCurrentUser();
      const kanban = await this.getKanban(projectCode, { assignedTo: [user.id] });
      const items = sortWorkItems(listMySprintWorkItems(kanban, targetSprintNumber), sort);
      return this.toSprintRows(items);
    },
    toSprintRows(items) {
      return Promise.all(
        items.map(async (item) => {
          const full = await this.getWorkItem(item.code);
          return toSprintRow({ ...item, ...full });
        }),
      );
    },
    getWorkItemFileName(workItemId, fileId) {
      return api("GET", `/api/workItem/${workItemId}/fileName/${fileId}`);
    },
    downloadWorkItemFile(workItemId, fileId) {
      return api("GET", `/api/workItem/${workItemId}/file/${fileId}`);
    },
    async resolveWorkItemFiles(files = []) {
      return Promise.all(
        files.map(async (file) => {
          const name = file.name || (await this.getWorkItemFileName(file.workItemId, file.id));
          return toAttachment({ ...file, name });
        }),
      );
    },
    async listWorkItemFiles(code) {
      const item = await this.getWorkItem(code);
      return this.resolveWorkItemFiles(item.files ?? []);
    },
    async getTicketNote(code, { descriptionFormat = "html", bugsDetectedTag = "Bugs Detected" } = {}) {
      const item = await this.getWorkItem(code);
      const files = await this.resolveWorkItemFiles(item.files ?? []);
      return toTicketNote({ ...item, files }, { descriptionFormat, bugsDetectedTag });
    },
    async listProjectTags(projectId) {
      const rows = await api("GET", `/api/projectTag?projectId=${projectId}`);
      return (rows ?? []).map((tag) => ({
        id: tag.id ?? tag.tagId,
        name: String(tag.name ?? tag.tagName ?? "").trim(),
      })).filter((tag) => tag.id && tag.name);
    },
    setWorkItemTag(workItemId, tagId, add) {
      return api("POST", `/api/WorkItem/${workItemId}/tag/${tagId}/${add ? "true" : "false"}`);
    },
    async planTagChange(code, { add = [], remove = [] } = {}) {
      const { projectCode } = parseTicketKey(code);
      const item = await this.getWorkItem(code);
      const projectTags = await this.listProjectTags(item.projectId);
      return planTagChanges({
        code,
        projectCode,
        workItemId: item.id,
        projectId: item.projectId,
        projectTags,
        currentTags: item.tags ?? [],
        addQueries: add,
        removeQueries: remove,
      });
    },
    async applyTagChanges(plan) {
      let item;
      for (const entry of plan.removes) {
        item = await this.setWorkItemTag(plan.workItemId, entry.tagId, false);
      }
      for (const entry of plan.adds) {
        item = await this.setWorkItemTag(plan.workItemId, entry.tagId, true);
      }
      return item;
    },
    async planComment(code, plainText, { attachmentPaths = [] } = {}) {
      const { projectCode } = parseTicketKey(code);
      const html = plainTextToCommentHtml(plainText);
      const item = await this.getWorkItem(code);
      const excerpt = plainText.trim().replace(/\s+/g, " ").slice(0, 160);
      const payloads = await loadAttachmentPayloads(attachmentPaths);
      return {
        code,
        projectCode,
        workItemId: item.id,
        html,
        excerpt,
        attachmentPaths: payloads.map((p) => p.absolutePath),
        attachmentNames: payloads.map((p) => p.name),
        _payloads: payloads,
      };
    },
    async publishComment(plan) {
      if (typeof postMultipart !== "function") {
        throw new Error("publishComment requires a session client with multipart support");
      }
      const payloads = plan._payloads ?? (await loadAttachmentPayloads(plan.attachmentPaths ?? []));
      const fields = buildCommentMultipartFields({ comment: plan.html }, payloads);
      return postMultipart(`/api/WorkItem/${plan.workItemId}/comment`, fields);
    },
    getMyDailyReport(date) {
      return api("GET", `/api/effort/myDailyReport/${date}`);
    },
    getGoogleCalendar(date) {
      return api("GET", `/api/google/calendar/${date}`);
    },
    getWorkItemsEfforts(date) {
      return api("GET", `/api/WorkItems/efforts/${date}`);
    },
    listCurrentSubcategories() {
      return api("GET", "/api/user/current/subcategory");
    },
    listProjectsWithCategories() {
      return api("GET", "/api/project?includeCategories=true");
    },
    saveDailyReport(body) {
      if (body?.status !== 0) {
        throw new Error("saveDailyReport only allows draft status 0");
      }
      return api("POST", "/api/Effort/DailyReport", body);
    },
    getMyDailyReport(date) {
      return api("GET", `/api/effort/myDailyReport/${date}`);
    },
    getGoogleCalendar(date) {
      return api("GET", `/api/google/calendar/${date}`);
    },
    getWorkItemsEfforts(date) {
      return api("GET", `/api/WorkItems/efforts/${date}`);
    },
    listCurrentSubcategories() {
      return api("GET", "/api/user/current/subcategory");
    },
    listProjectsWithCategories() {
      return api("GET", "/api/project?includeCategories=true");
    },
    saveDailyReport(body) {
      if (body?.status !== 0) {
        throw new Error("saveDailyReport only allows draft status 0");
      }
      return api("POST", "/api/Effort/DailyReport", body);
    },
  };
}
