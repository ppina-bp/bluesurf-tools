export const CONFIG_VERSION = 1;

export function defaultConfig() {
  return {
    version: CONFIG_VERSION,
    surf: {
      origin: "https://surf.bluepeople.com",
    },
    workstore: {
      kind: "path",
      root: "",
      layout: {
        tickets: "Tickets",
        sprints: "Sprints",
      },
      vcs: {
        tracked: false,
      },
    },
    harnesses: {
      enabled: ["cursor", "codex", "claude"],
    },
    skills: {
      matt_pocock: true,
      source: "",
    },
    ticket: {
      bugs_detected_tag: "Bugs Detected",
      diagnose_types: ["Bug", "Issue"],
      after_pull: "ask",
      commit_subject_prefix: true,
      description: "html",
      comment: {
        on_handoff: "ask",
      },
      done: {
        delete_folder: true,
      },
    },
    pull: {
      download_attachments: true,
    },
    sprint: {
      sort: "priority",
    },
    mine: {
      include_done: false,
    },
    move: {
      require_preview: true,
    },
    daily_report: {
      hours_cap: 8,
    },
  };
}