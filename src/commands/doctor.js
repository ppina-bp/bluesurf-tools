import { parseCommonArgs } from "../argv.js";
import { formatDoctorReport, runDoctor } from "../doctor.js";

export async function doctorCommand(argv) {
  const { options } = parseCommonArgs(argv);
  const report = await runDoctor({ cwd: options.cwd });
  if (options.json) {
    console.log(JSON.stringify(formatDoctorReport(report), null, 2));
  } else {
    for (const line of report.ok) console.log(`ok: ${line}`);
    for (const line of report.warnings ?? []) console.warn(`warn: ${line}`);
    for (const line of report.issues) console.warn(`issue: ${line}`);
  }
  return report.issues.length > 0 ? 1 : 0;
}