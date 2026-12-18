function traverseAndCheck (obj, type, results) {
  if (obj instanceof type) {
    results.push(obj);
  }

  if (obj instanceof Node) {
    obj.findAll(type, results);
  }
}

export class Node {
  constructor (lineno, colno) {
    this.lineno = lineno;
    this.colno = colno;

    for (let i = 0, len = this.fields.length; i < len; i++) {
      const field = this.fields[i];

      // The first two args are line/col numbers, so offset by 2
      let val = arguments[i + 2];

      // Fields should never be undefined, but null. It makes
      // testing easier to normalize values.
      if (val === undefined) {
        val = null;
      }

      this[field] = val;
    }
  }

  get typename () {
    return this.constructor.name;
  }

  findAll (type, results = []) {
    for (const field of this.fields) {
      traverseAndCheck(this[field], type, results);
    }

    return results;
  }

  iterFields (func) {
    for (const field of this.fields) {
      func(this[field], field);
    }
  }
}

// Abstract nodes
export class Value extends Node {
  get fields () {
    return ['value'];
  }
}

// Concrete nodes
export class NodeList extends Node {
  constructor (lineno, colno, nodes) {
    super(lineno, colno, nodes ?? []);
  }

  get fields () { return ['children']; }

  addChild (node) {
    this.children.push(node);
  }

  findAll (type, results = []) {
    for (const child of this.children) {
      traverseAndCheck(child, type, results);
    }

    return results;
  }
}

export class Root extends NodeList { }
export class Literal extends Value { }
export class Symbol extends Value { }
export class Group extends NodeList { }
class ArrayNode extends NodeList { get typename () { return 'Array'; } }
export class Pair extends Node { get fields () { return ['key', 'value']; } }
export class Dict extends NodeList { }
export class LookupVal extends Node { get fields () { return ['target', 'val']; } }
export class If extends Node { get fields () { return ['cond', 'body', 'else_']; } }
export class IfAsync extends If { }
export class InlineIf extends Node { get fields () { return ['cond', 'body', 'else_']; } }
export class For extends Node { get fields () { return ['arr', 'name', 'body', 'else_']; } }
export class AsyncEach extends For { }
export class AsyncAll extends For { }
export class Macro extends Node { get fields () { return ['name', 'args', 'body']; } }
export class Caller extends Macro { }
export class Import extends Node { get fields () { return ['template', 'target', 'withContext']; } }

export class FromImport extends Node {
  get typename () { return 'FromImport'; }
  get fields () { return ['template', 'names', 'withContext']; }

  constructor (lineno, colno, template, names, withContext) {
    super(lineno, colno, template, names ?? new NodeList(), withContext);
  }
}

export class FunCall extends Node { get fields () { return ['name', 'args']; } }
export class Filter extends FunCall { }
export class FilterAsync extends Filter { get fields () { return ['name', 'args', 'symbol']; } }
export class KeywordArgs extends Dict { }
export class Block extends Node { get fields () { return ['name', 'body']; } }
export class Super extends Node { get fields () { return ['blockName', 'symbol']; } }
class TemplateRef extends Node { get fields () { return ['template']; } }
export class Extends extends TemplateRef { }
export class Include extends Node { get fields () { return ['template', 'ignoreMissing']; } }
export class Set extends Node { get fields () { return ['targets', 'value']; } }
export class Switch extends Node { get fields () { return ['expr', 'cases', 'default']; } }
export class Case extends Node { get fields () { return ['cond', 'body']; } }
export class Output extends NodeList { }
export class Capture extends Node { get fields () { return ['body']; } }
export class TemplateData extends Literal { }
class UnaryOp extends Node { get fields () { return ['target']; } }
export class BinOp extends Node { get fields () { return ['left', 'right']; } }
export class In extends BinOp { }
export class Is extends BinOp { }
export class Or extends BinOp { }
export class And extends BinOp { }
export class Not extends UnaryOp { }
export class Add extends BinOp { }
export class Concat extends BinOp { }
export class Sub extends BinOp { }
export class Mul extends BinOp { }
export class Div extends BinOp { }
export class FloorDiv extends BinOp { }
export class Mod extends BinOp { }
export class Pow extends BinOp { }
export class Neg extends UnaryOp { }
export class Pos extends UnaryOp { }
export class Compare extends Node { get fields () { return ['expr', 'ops']; } }
export class CompareOperand extends Node { get fields () { return ['expr', 'type']; } }
export class CallExtension extends Node {
  constructor (ext, prop, args, contentArgs) {
    super();

    this.extName = ext.__name || ext;
    this.prop = prop;
    this.args = args || new NodeList();
    this.contentArgs = contentArgs || [];
    this.autoescape = ext.autoescape;
  }

  get fields () { return ['extName', 'prop', 'args', 'contentArgs']; }
}
export class CallExtensionAsync extends CallExtension { }

// This is hacky, but this is just a debugging function anyway
function print (str, indent, inline) {
  const lines = str.split('\n');

  for (let i = 0, len = lines.length; i < len; i++) {
    const line = lines[i];

    if (line && ((inline && i > 0) || !inline)) {
      process.stdout.write((' ').repeat(indent));
    }
    const nl = (i === lines.length - 1) ? '' : '\n';
    process.stdout.write(`${line}${nl}`);
  }
}

// Print the AST in a nicely formatted tree format for debuggin
export function printNodes (node, indent) {
  indent = indent || 0;

  print(node.typename + ': ', indent);

  if (node instanceof NodeList) {
    print('\n');
    for (const n of node.children) {
      printNodes(n, indent + 2);
    }
  } else if (node instanceof CallExtension) {
    print(`${node.extName}.${node.prop}\n`);

    if (node.args) {
      printNodes(node.args, indent + 2);
    }

    if (node.contentArgs) {
      for (const n of node.contentArgs) {
        printNodes(n, indent + 2);
      }
    }
  } else {
    const nodes = [];
    let props = null;

    node.iterFields((val, fieldName) => {
      if (val instanceof Node) {
        nodes.push([fieldName, val]);
      } else {
        props = props || {};
        props[fieldName] = val;
      }
    });

    if (props) {
      print(JSON.stringify(props, null, 2) + '\n', null, true);
    } else {
      print('\n');
    }

    for (const [fieldName, n] of nodes) {
      print(`[${fieldName}] =>`, indent + 2);
      printNodes(n, indent + 4);
    }
  }
}

export { ArrayNode as Array };
