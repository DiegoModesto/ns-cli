# @diegomodesto/ns

[🇧🇷 Português](README.md) | 🇺🇸 English

A TypeScript-first CLI for NetSuite SuiteCloud projects. It is a layer on top of the official [SuiteCloud CLI](https://www.npmjs.com/package/@oracle/suitecloud-cli): `suitecloud` still handles authentication and deployment, while `nsk` handles what is manual today — compiling TypeScript, finding the right `.js` in the File Cabinet, generating typed scripts and switching accounts.

> **Status:** `0.4.0` — new: JavaScript projects in `nsk init` (`--language javascript`), `nsk generate` formats new scripts with the project's Biome, and `nsk doctor` checks that project dependencies are installed. Validated in a sandbox: `init`, `generate`, `build`, `validate` and `deploy --dry-run`. `upload`, `watch`, `deploy` and `account` have not been validated against a real account yet — if something fails, please open an [issue](https://github.com/DiegoModesto/ns-cli/issues).

## Requirements

- Node.js `>= 22.12`
- [SuiteCloud CLI](https://www.npmjs.com/package/@oracle/suitecloud-cli) installed and configured (`suitecloud account:setup`)

## Installation

```bash
npm install -g @diegomodesto/ns
nsk --version
```

Projects created by `nsk init` also get `@diegomodesto/ns` in their `devDependencies`, so `npm run build`/`watch`/`deploy` work without the global install.

To use it from source:

```bash
git clone git@github.com:DiegoModesto/ns-cli.git
cd ns-cli
npm install
npm run build
npm link        # makes the "nsk" command available globally
```

## Usage

```bash
nsk --version
nsk init my-project                              # create an SDF project ready for TypeScript
nsk doctor                                       # check the environment and show how nsk sees the project
nsk templates list                               # list the available templates
nsk templates show user-event-script             # print the TypeScript template
nsk templates show restlet --language javascript # JavaScript version
nsk templates show script-object                 # SDF object (XML) with deployment
nsk generate user-event-script ue_sales_order    # create src/Source/ue_sales_order.ts from the template
nsk upload src/Source/App/ue_sales_order.ts      # compile and upload the matching .js
nsk watch                                        # compile and upload on every save
nsk deploy                                       # compile and deploy the project
nsk account use sandbox                          # switch the project's account
```

### `nsk doctor`

Run it inside a SuiteCloud project (from any subfolder):

```text
✔ Node.js          v22.18.0
✔ SuiteCloud CLI   3.0.2
✔ Project root     /Users/you/Repos/my-project
✔ Config           defaults (no ns.config.json)
✔ FileCabinet      src/FileCabinet
✔ TypeScript       src/Source → src/FileCabinet/SuiteScripts (tsconfig.json)
✔ Dependencies     installed (node_modules)
✔ Auth ID          sandbox
```

It exits with code `1` when something is missing (CLI not installed, project dependencies not installed, invalid `ns.config.json`, account not set up).

### Interactive mode

Not sure which command to use? Open the menu and answer the questions, like `suitecloud -i`:

```bash
nsk                          # no arguments, in a terminal: opens the menu
nsk -i                       # menu with every command
nsk deploy -i                # only the questions of one command
```

Use the arrow keys to move, type to filter long lists (templates, files) and Enter to confirm. The menu only asks what makes sense for the project: it lists the templates, the files that can be uploaded and the configured auth IDs, offers `--object` only for the types with an SDF object, asks `--asv` only in account customization projects and asks about overwriting only when the file already exists. At the end it shows the **equivalent command** (e.g. `nsk deploy --dry-run`) and asks whether to run it, so next time you can run it directly. `Ctrl+C` cancels at any time.

### Help and language

```bash
nsk --help                   # grouped commands, with explanations
nsk deploy --help            # options and examples of a command (or: nsk help deploy)
nsk language                 # show the current language and where it comes from
nsk language es              # switch to Spanish (en, es, pt)
nsk language auto            # follow the computer language again
nsk --help --lang pt         # only this command in Portuguese
```

The help, the interactive mode and `nsk language` are available in **English, Portuguese and Spanish**. With no configuration, `nsk` uses the computer language: the terminal one (`LC_ALL`, `LC_MESSAGES`, `LANG`) and, when that is not set, the system language (on macOS, the one in System Settings → Language & Region). Languages without a translation fall back to English.

Precedence: `--lang` (anywhere in the command line) → `NSK_LANG` variable → language saved with `nsk language` → computer language → English. The saved language lives in `~/.config/nsk/settings.json` (Windows: `%APPDATA%\nsk\settings.json`). Error and progress messages stay in English.

### `nsk init`

Creates a SuiteCloud project ready for TypeScript, from a project template:

```bash
nsk init my-project                      # account customization project, standard template
nsk init my-app --suiteapp --publisher-id com.acme --project-id myapp [--project-version 1.0.0]
nsk init my-project --template minimal   # only the TypeScript setup
nsk init my-project --language javascript            # JavaScript, no build step
nsk init my-project -t github:acme/ns-template#v2    # your own template (folder or git repository)
```

It runs `suitecloud project:create` (which still writes `manifest.xml`, `deploy.xml` and `suitecloud.config.js`), adds `package.json`, `tsconfig.json`, `ns.config.json`, `rollup.config.mjs` and `src/Source/`, lays the template over them and runs `npm install` (skip it with `--no-install`). The folder is `<name>` or, for SuiteApps, `<publisherid>.<projectid>`. A folder that is not empty is only used with `--force`.

The `.js` files go to a folder named after the project in PascalCase: `nsk init my-project` uses `src/FileCabinet/SuiteScripts/MyProject` (tsconfig `outDir`) and uploads to `/SuiteScripts/MyProject/...`, so projects sharing an account do not mix their files. For SuiteApps the folder is still `SuiteApps/<publisherid>.<projectid>`.

**Language (`-l, --language`):** `typescript` (default and recommended) or `javascript`. In JavaScript, the AMD scripts (`define`) live directly in `src/FileCabinet/SuiteScripts/<ProjectName>` (for SuiteApps, `SuiteApps/<publisherid>.<projectid>`): there is no `tsconfig`, rollup or `nsk build`, `package.json` only has `watch`, `upload`, `deploy` and `validate`, and `ns.config.json` points `scriptsDir` to that folder (used by `nsk generate`). In interactive mode, **TypeScript (recommended)** is listed first.

#### Project templates

| Template | What it adds |
|---|---|
| `standard` (default) | `src/Source/App/{_EntryPoints,lib,services}` layout with an example User Event; tests with [Vitest](https://vitest.dev) and mocks of the `N/*` modules in `test/mocks/N`; lint and formatting with [Biome](https://biomejs.dev); `.vscode/` (`nsk watch`/`upload`/`build` tasks, the [snippets](#vs-code-snippets) installed in the project, recommended extensions, format on save); GitHub Actions running lint, typecheck, tests and build; `README.md` |
| `minimal` | Only what `nsk init` always generates (tsconfig, rollup, empty `src/Source/`) |

In JavaScript, `standard` has the same layout and example in `src/FileCabinet/SuiteScripts/<ProjectName>/App`, tests in `test/*.test.js` (`loadScript()` from `test/amd.js` loads the AMD file and passes the `test/mocks/N` mocks as its dependencies), Biome, `.vscode/` and CI (lint and tests). `minimal` only has `package.json` with the `nsk` scripts.

`standard` scripts: `npm test`, `npm run typecheck` (scripts and tests), `npm run lint`, `npm run format`, plus `build`, `watch`, `upload` and `deploy`. `nsk generate` already formats the new file with the project's Biome (when the project has a `biome.json` and Biome installed), so it passes `npm run lint` right away; the only warning that may remain is the `N/log` import you have not used yet. The unused-parameters rule is off, since entry points always receive `context`. Linting uses Biome instead of ESLint because `typescript-eslint` does not work with TypeScript 7 yet.

In tests, every `N/<module>` import loads `test/mocks/N/<module>.ts` (set up in `vitest.config.mjs`), so you control NetSuite with `vi.mocked(search.create).mockReturnValue(...)`. When a script uses a module with no mock yet, add the file exporting `vi.fn()` for the functions it uses.

**Your own template:** `--template` takes a folder (`./templates/acme`) or a git repository (`github:user/repo`, `https://…/repo.git`, `git@host:repo.git`; a trailing `#branch` or `#tag` picks the version). Repositories are cloned with `git clone --depth 1`. The template's files are copied into the project, and:

- `package.json` is merged into the generated one: `scripts`, `devDependencies` and other objects get the template's keys; other fields are replaced.
- `.gitignore` (or `_gitignore`) has its lines added to the project's `.gitignore`.
- Other files replace the generated ones (for example, your own `tsconfig.json`).
- `template.json` (optional, with a `description`) and `.git` are not copied.
- In text files and in file paths (e.g. a `{{outDir}}` folder), the markers `{{name}}`, `{{packageName}}`, `{{sourceDir}}` (`src/Source`), `{{outDir}}` (e.g. `src/FileCabinet/SuiteScripts/MyProject`) and `{{fileCabinetFolder}}` (e.g. `/SuiteScripts/MyProject`) are filled in; other `{{...}}` are left as they are.

A template that does not exist or cannot be cloned fails before any file is created.

**TypeScript 7 + rollup:** TypeScript 7 no longer emits AMD (`define`), which SuiteScript requires. In projects created by `nsk init`, `tsc` only type-checks (`noEmit`) and rollup emits one AMD `.js` per module, keeping the folder structure and the `@NApiVersion`/`@NScriptType` header. `nsk build`, `nsk upload` and `nsk watch` run both in sequence, and rollup only runs when the check has no errors. Import NetSuite modules as namespaces (`import * as record from 'N/record'`): they have no default export, and the build rejects `import record from 'N/record'`.

### `nsk build`

Compiles the project: `tsc -p <tsconfig>` and, when `ns.config.json` sets `"bundler": "rollup"`, `rollup -c` afterwards.

### `nsk generate`

Creates a script from the [templates](#templates) (alias `nsk g`):

```bash
nsk generate user-event-script ue_sales_order --dir App/_EntryPoints
nsk generate restlet rl_orders --language javascript
nsk generate user-event-script ue_sales_order --dir App/_EntryPoints --object --record-type SALESORDER
```

| Option | Description |
|---|---|
| `-l, --language` | `typescript` (default when the project has a `tsconfig`) or `javascript` |
| `-d, --dir` | Subfolder inside the scripts folder |
| `--object` | Also generate `Objects/customscript_<id>.xml` with its deployment, pointing at the `.js` in the File Cabinet |
| `--script-id` | Id after `customscript_` (default: the name in snake_case) |
| `--record-type` | Deployment record, e.g. `SALESORDER` (required with `--object`) |
| `--force` | Overwrite existing files (by default nothing is overwritten) |

Destination: TypeScript goes to the tsconfig `rootDir`; JavaScript goes to `scriptsDir` from `ns.config.json` or, without it, to `FileCabinet/SuiteScripts` (in SuiteApps, `FileCabinet/SuiteApps/<publisherid>.<projectid>`). For now `--object` supports Client Script and User Event Script, the types the XML template covers.

### `nsk upload`

Uploads files to the File Cabinet. It takes `.ts` sources (the compiled `.js` is uploaded) and files already inside the `FileCabinet` folder:

```bash
nsk upload src/Source/App/ue_sales_order.ts
nsk upload src/FileCabinet/SuiteScripts/lib/utils.js src/Source/App/cs_order.ts
nsk upload --dry-run src/Source/App/*.ts     # only print source → File Cabinet path
nsk upload --no-compile src/Source/App/a.ts  # upload the existing .js without compiling
```

When any file is a `.ts`, the project is compiled once (with the project's own `tsc`) and every file goes in a single `suitecloud file:upload` call. SuiteCloud only accepts files inside `/SuiteScripts`, `/SuiteApps`, `/Templates/E-mail Templates`, `/Templates/Marketing Templates` and `/Web Site Hosting Files`; `nsk` rejects anything else before calling `suitecloud`.

### `nsk watch`

Replaces the VS Code "compile watch" + "upload" tasks: runs `tsc --watch` and uploads every changed file inside `FileCabinet`.

```bash
nsk watch              # compile and upload on every save
nsk watch --no-upload  # compile only
```

- Nothing is uploaded on the first build; only changes made after it.
- **Nothing is uploaded while TypeScript reports errors** (tsc emits `.js` even with errors).
- Changes close together are batched into one upload, and uploads never run in parallel.
- Files with the same content as their last upload are not uploaded again.
- `.map`, `.d.ts`, `.tsbuildinfo` and hidden files are ignored. Deleted files stay in the account.
- A failed upload is printed and `watch` keeps running. `Ctrl+C` stops everything.
- In projects without a `tsconfig`, it uploads changed files in `FileCabinet` without compiling.

### `nsk validate` and `nsk deploy`

They compile the project (when there is a `tsconfig`; skip it with `--no-compile`) and call `suitecloud`:

```bash
nsk validate                 # suitecloud project:validate
nsk validate --server        # validate on the server
nsk deploy --dry-run         # preview, without changing the account
nsk deploy                   # suitecloud project:deploy
nsk deploy --asv WARNING     # continue even with account-specific values
```

`--asv` (`--accountspecificvalues`) only applies to account customization projects; `nsk` rejects it in SuiteApps.

### `nsk account`

```bash
nsk account list             # configured auth IDs (→ marks the project's one)
nsk account use sandbox      # switch the project.json defaultAuthId
nsk account setup            # log in to an account (suitecloud account:setup)
```

`account use` checks that the auth ID exists before writing it to `project.json`, keeping the other keys.

### Protected accounts

List in `protectedAuthIds` (in `ns.config.json`) the auth IDs that must not be changed by mistake, such as production. When one of them is in `project.json`, `nsk deploy`, `nsk upload` and `nsk watch` ask for confirmation before changing the account; `--yes` skips the question. Without an interactive terminal (CI), they fail unless `--yes` is given. `nsk deploy --dry-run` and `nsk validate` never ask.

## Configuration

`nsk` reads the project from:

| Source | What is used |
|---|---|
| `suitecloud.config.js` | `defaultProjectFolder` (default `src`) → the `FileCabinet` folder lives inside it |
| `tsconfig.json` | `compilerOptions.rootDir` (`.ts` sources) and `outDir` (compiled `.js`, inside `FileCabinet`); follows relative `extends` |
| `project.json` | `defaultAuthId`, created by `suitecloud account:setup` |
| `ns.config.json` | Optional, to override the values above |

Example `ns.config.json` (every field is optional):

```jsonc
{
  "tsconfig": "tsconfig.build.json",          // default: tsconfig.json
  "sourceDir": "src/Source",                  // overrides compilerOptions.rootDir
  "outDir": "src/FileCabinet/SuiteScripts",   // overrides compilerOptions.outDir
  "bundler": "rollup",                        // runs "rollup -c" after a clean check (set by nsk init)
  "scriptsDir": "src/FileCabinet/SuiteScripts/MyProject", // where nsk generate creates JavaScript scripts
  "protectedAuthIds": ["production"]          // ask before deploy/upload/watch on these auth IDs
}
```

With this setup, `src/Source/App/ue_sales_order.ts` is compiled to `src/FileCabinet/SuiteScripts/App/ue_sales_order.js` and uploaded as `/SuiteScripts/App/ue_sales_order.js`. Projects without a `tsconfig` work as plain JavaScript.

## Templates

All of them use `@NApiVersion 2.1` and `@NModuleScope SameAccount`. The TypeScript versions use the [`@hitc/netsuite-types`](https://www.npmjs.com/package/@hitc/netsuite-types) types, and the JavaScript versions use `define` (AMD).

| Id | `@NScriptType` | Languages |
|---|---|---|
| `custom-module` | — (module) | JS, TS |
| `scheduled-script` | `ScheduledScript` | JS, TS |
| `client-script` | `ClientScript` | JS, TS |
| `user-event-script` | `UserEventScript` | JS, TS |
| `map-reduce-script` | `MapReduceScript` | JS, TS |
| `suitelet` | `Suitelet` | JS, TS |
| `restlet` | `Restlet` | JS, TS |
| `event-subscriber` | `EventSubscriber` | JS, TS |
| `mass-update-script` | `MassUpdateScript` | JS, TS |
| `portlet-script` | `Portlet` | JS, TS |
| `workflow-action-script` | `WorkflowActionScript` | JS, TS |
| `bundle-installation-script` | `BundleInstallationScript` | JS, TS |
| `sdf-installation-script` | `SDFInstallationScript` | JS, TS |
| `script-object` | SDF object (Client/User Event + deployment) | XML |

The `script-object` template uses the `{{scriptType}}`, `{{scriptId}}`, `{{description}}`, `{{name}}`, `{{scriptFile}}`, `{{logLevel}}`, `{{recordType}}` and `{{status}}` markers, filled in by `nsk generate --object` (`{{scriptFile}}` is the full File Cabinet path, e.g. `/SuiteScripts/App/ue.js`).

Built-in best practices:

- Client Script validation entry points (`saveRecord`, `validateField`, `validateLine`, `validateInsert`, `validateDelete`) return `true` — otherwise NetSuite blocks the action.
- RESTlets return a response body; in TypeScript, `delete_` is exported as `delete`.
- The Map/Reduce `summarize` logs the errors from the `getInputData`, `map` and `reduce` stages.

## VS Code snippets

[`snippets/NetSuiteSnippets.json`](snippets/NetSuiteSnippets.json) contains the same templates as VS Code snippets (`ns*` prefixes for JavaScript, `ts*` for TypeScript), plus imports and utilities.

Projects created from the `standard` template already have the snippets in `.vscode/netsuite.code-snippets` (the project's language plus XML): VS Code loads that file by itself, nothing to install. To use them in any project, install them as global snippets:

1. `Ctrl/Command + Shift + P` → **Snippets: Configure Snippets** → **New Global Snippets file...**
2. Paste the content of `snippets/NetSuiteSnippets.json` and save.
3. Type a prefix (e.g. `tsUserEvent`) in a `.ts` file and press `Tab`.

The snippets are the source of the templates: after changing the JSON, run `npm run sync:templates` to regenerate the `templates/` folder and the project templates' `.code-snippets`. CI fails if they are out of sync.

## Development

```bash
npm install
npm run typecheck        # CLI code + TypeScript templates
npm test                 # vitest
npm run build            # build dist/ with tsup
npm run sync:templates   # regenerate templates/ from the snippets
```

Layout:

```
src/
  commands/          CLI commands (one file per command)
  core/              config, paths, suitecloud/tsc/rollup wrappers, watch upload queue, init scaffold
templates/           generated templates (javascript/, typescript/, sdf/, manifest.json)
project-templates/   nsk init project templates (typescript/ and javascript/: standard, minimal)
snippets/            VS Code snippets (source of the templates)
scripts/             maintenance scripts
test/                tests
```
