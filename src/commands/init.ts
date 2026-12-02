import { join, relative } from 'node:path';
import { type Command, Option } from 'commander';
import { writeGenerated } from '../core/generate.js';
import {
  applyProjectTemplate,
  DEFAULT_PROJECT_TEMPLATE,
  listProjectTemplates,
  loadProjectTemplate,
  parseTemplateSpec,
  type ProjectTemplateSource,
  type TemplateFile,
} from '../core/project-template.js';
import {
  assertEmptyFolder,
  ensureGitignore,
  installDependencies,
  projectFolderName,
  scaffoldFiles,
  type ProjectLanguage,
  type ScaffoldOptions,
  scaffoldTokens,
} from '../core/scaffold.js';
import { SuiteCloud } from '../core/suitecloud.js';
import { NskError } from '../errors.js';
import { format, formatExamples, type Messages } from '../i18n.js';

export interface InitOptions {
  suiteapp: boolean;
  publisherId?: string;
  projectId?: string;
  projectVersion: string;
  language: ProjectLanguage;
  /** Built-in template id, folder or git repository (see parseTemplateSpec). */
  template: string;
  install: boolean;
  force: boolean;
}

export interface InitDeps {
  cwd: string;
  suitecloud: Pick<SuiteCloud, 'createProject'>;
  install: (dir: string) => Promise<void>;
  /** Reads the template's files (clones git templates). */
  loadTemplate?: (source: ProjectTemplateSource) => Promise<TemplateFile[]>;
  /** Version of the running nsk, pinned in the new project's devDependencies. */
  nskVersion?: string;
}

export function registerInit(program: Command, t: Messages, version: string): void {
  program
    .command('init')
    .description(t.init.description)
    .argument('<name>', t.init.name)
    .option('--suiteapp', t.init.suiteapp, false)
    .option('--publisher-id <id>', t.init.publisherId)
    .option('--project-id <id>', t.init.projectId)
    .option('--project-version <version>', t.init.projectVersion, '1.0.0')
    .addOption(
      new Option('-l, --language <language>', t.init.language).choices(['typescript', 'javascript']).default('typescript'),
    )
    .option(
      '-t, --template <template>',
      format(t.init.template, { templates: listProjectTemplates().map((template) => template.id).join(', ') }),
      DEFAULT_PROJECT_TEMPLATE,
    )
    .option('--no-install', t.init.noInstall)
    .option('--force', t.init.force, false)
    .addHelpText('after', formatExamples(t.help.examples, t.init.examples))
    .action(async (name: string, options: InitOptions) => {
      const cwd = process.cwd();
      const dir = await runInit(name, options, {
        cwd,
        suitecloud: new SuiteCloud(cwd),
        install: (folder) => installDependencies(folder),
        nskVersion: version,
      });
      console.log(`\n✔ Created ${relative(cwd, dir) || '.'}\n\nNext steps:`);
      console.log(`  cd ${relative(cwd, dir)}`);
      if (!options.install) console.log('  npm install');
      console.log('  suitecloud account:setup');
      // The standard template keeps entry points in App/_EntryPoints; the others start with an empty source folder.
      const entryDir = options.template === DEFAULT_PROJECT_TEMPLATE ? ' --dir App/_EntryPoints' : '';
      console.log(`  nsk generate user-event-script ue_example${entryDir}`);
      console.log('  nsk doctor');
    });
}

/** Creates the SuiteCloud project, adds the TypeScript setup and installs dependencies; returns its folder. */
export async function runInit(name: string, options: InitOptions, deps: InitDeps): Promise<string> {
  if (!/^[\w.-]+$/.test(name)) {
    throw new NskError(`Invalid project name "${name}".`, 'Use letters, digits, "_", "-" or ".".');
  }
  let suiteApp: ScaffoldOptions['suiteApp'] = null;
  if (options.suiteapp) {
    if (!options.publisherId || !options.projectId) {
      throw new NskError('A SuiteApp needs a publisher id and a project id.', 'Pass --publisher-id com.acme --project-id myapp.');
    }
    suiteApp = { publisherId: options.publisherId, projectId: options.projectId };
  }

  const scaffold: ScaffoldOptions = { name, suiteApp, language: options.language, nskVersion: deps.nskVersion };
  const dir = join(deps.cwd, projectFolderName(scaffold));
  assertEmptyFolder(dir, options.force);
  // Read the template first: a wrong path or repository must fail before anything is created.
  const template = await (deps.loadTemplate ?? loadProjectTemplate)(parseTemplateSpec(options.template, deps.cwd, options.language));

  await deps.suitecloud.createProject({
    name,
    suiteApp: suiteApp && { ...suiteApp, projectVersion: options.projectVersion },
    overwrite: options.force,
  });
  const applied = applyProjectTemplate(scaffoldFiles(dir, scaffold), template, dir, scaffoldTokens(scaffold));
  // The folder held only what suitecloud just created, unless --force; template files may replace those.
  writeGenerated(applied.files, true);
  ensureGitignore(join(dir, '.gitignore'), ['node_modules', '.env', ...applied.gitignore]);
  if (options.install) await deps.install(dir);
  return dir;
}
