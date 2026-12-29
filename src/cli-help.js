export function printRootHelp() {
  console.log(`bluesurf — Blue Surf CLI

  bluesurf setup | login | upgrade [--with-matt] | config get <key>
  bluesurf pr-gates [--cwd path] [--base origin/dev] [--mode full|fast] [--json]
  bluesurf guide <id> | bluesurf guide --list
  bluesurf repo --help
  bluesurf ticket --help
  bluesurf sprint --help
  bluesurf daily-report fetch|plan|apply <date> …

  Global: --cwd <path>  --project <code>  --json  --yes  --all  --headed
`);
}

export function printRepoHelp() {
  console.log(`bluesurf repo

  bluesurf repo init [--cwd path] [--project code] [--in-repo] [--tracked | --no-tracked]
  bluesurf repo paths [--cwd path] [--json]
  bluesurf repo doctor [--cwd path] [--json]
`);
}

export function printTicketHelp() {
  console.log(`bluesurf ticket <CODE> <action>

  pull | read | paths | status | handoff | check | done | move | comment | tag

  check implement|acceptance|deliver [--base origin/dev] [--mode full|fast] [--skip-verify]

  Examples:
    bluesurf ticket PRY-1 pull --json
    bluesurf ticket PRY-1 status --json
    bluesurf ticket PRY-1 check deliver --cwd ~/app
`);
}

export function printSprintHelp() {
  console.log(`bluesurf sprint [<selector>] <subcommand>

  selector: current (default) | previous | <N> | all (only with mine)

  list | note | mine | review

  Examples:
    bluesurf sprint note
    bluesurf sprint all mine --json
    bluesurf sprint previous review
`);
}

export function printGuideList(ids) {
  console.log("Guide ids:");
  for (const id of ids) console.log(`  ${id}`);
}