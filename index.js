import * as lib from './src/lib.js';
import { Environment, Template } from './src/environment.js';
import Loader from './src/loader.js';
import * as loaders from './src/loaders.js';
import { precompile, precompileString } from './src/precompile.js';
import * as compiler from './src/compiler.js';
import * as parser from './src/parser.js';
import * as lexer from './src/lexer.js';
import runtime from './src/runtime.js';
import * as nodes from './src/nodes.js';
import installJinjaCompat from './src/jinja-compat.js';
import NullObject from './src/null-object.js';

// The browser build swaps loaders.js for web-loaders.js, so not every loader
// is defined in every build.
export const {
  FileSystemLoader,
  NodeResolveLoader,
  PackageLoader,
  PrecompiledLoader,
  DictLoader,
  FunctionLoader,
  PrefixLoader,
  WebLoader
} = loaders;

export {
  Environment,
  Template,
  Loader,
  compiler,
  parser,
  lexer,
  runtime,
  lib,
  nodes,
  installJinjaCompat,
  precompile,
  precompileString
};

// A single instance of an environment, since this is so commonly used
let e;

export function configure (templatesPath, opts = new NullObject()) {
  if (lib.isObject(templatesPath)) {
    opts = templatesPath;
    templatesPath = null;
  }

  let TemplateLoader;
  if (FileSystemLoader) {
    TemplateLoader = new FileSystemLoader(templatesPath, {
      watch: opts.watch,
      noCache: opts.noCache
    });
  } else if (WebLoader) {
    TemplateLoader = new WebLoader(templatesPath, {
      useCache: opts.web && opts.web.useCache,
      async: opts.web && opts.web.async
    });
  }

  e = new Environment(TemplateLoader, opts);

  if (opts && opts.express) {
    e.express(opts.express);
  }

  return e;
}

export function reset () {
  e = undefined;
}

export function compile (src, env, path, eagerCompile) {
  if (!e) {
    configure();
  }
  return new Template(src, env, path, eagerCompile);
}

export function render (name, ctx, cb) {
  if (!e) {
    configure();
  }

  return e.render(name, ctx, cb);
}

export function renderString (src, ctx, cb) {
  if (!e) {
    configure();
  }

  return e.renderString(src, ctx, cb);
}

const govjucks = {
  Environment,
  Template,
  Loader,
  FileSystemLoader,
  NodeResolveLoader,
  PackageLoader,
  PrecompiledLoader,
  DictLoader,
  FunctionLoader,
  PrefixLoader,
  WebLoader,
  compiler,
  parser,
  lexer,
  runtime,
  lib,
  nodes,
  installJinjaCompat,
  configure,
  reset,
  compile,
  render,
  renderString,
  precompile,
  precompileString,
};

export default govjucks;
export { govjucks as 'module.exports' };
