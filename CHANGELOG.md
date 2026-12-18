# Changelog

## Unreleased

### Breaking changes

* Govjucks is now an ES module package. It can still be loaded from CommonJS with `const govjucks = require('govjucks')` (no `.default` needed) using Node's `require(esm)` support, so the minimum supported Node version is now 22.19.0.

### New features

* Add parameter to the indent filter to allow the indentation of blank lines, inline with the [jinja version](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.indent). [#53](https://github.com/gunjam/govjucks/pull/53) @gunjam
* Add reverse parameter and keyword arg support to the dictsort filter to match the [jinja dictsort filter](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.dictsort) [#49](https://github.com/gunjam/govjucks/pull/49) @gunjam
* Add parameter to the trim filter to trim characters other than whitespace, matching the [jinja trim filter](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.trim). [#54](https://github.com/gunjam/govjucks/pull/54) @gunjam
* Add leeway parameter to the truncate filter to allow margin when truncating to length, changes trimming behavior so max length is inclusive of the end string (eg: "...") length matching the [jinja truncate filter](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.truncate). [#56](https://github.com/gunjam/govjucks/pull/56) @gunjam
* Add pprint filter to pretty print values. [#57](https://github.com/gunjam/govjucks/pull/57) @gunjam

### Fixes

* If using the replace filter to replace into a safe string, ensure the replacement string is escaped unless it is also marked safe. [#55](https://github.com/gunjam/govjucks/pull/55) @gunjam
* striptags filter now correctly handles `>` in tag attributes and other edge cases. [#50](https://github.com/gunjam/govjucks/pull/50) @gunjam

## v0.4.0

This release includes bug fixes and refactors, notably the removal of Chokidar
as a peer dependency as all template watch functionality was rewritten to use
the built in NodeJS file watch library. This means there is no longer a
sub-dependency on an old version of braces, which had a CVE.

There's also new features, as 4 new loaders have been added (similar to those
found in Jinja):

### Dictloader

Use the [DictLoader](docs/api.md#dictloader) to load templates from an object of
name keys and source values:

```javascript
const env = new govjucks.Environment(new govjucks.DictLoader({
  'page.njk': '<h1>Hello {{ name }}</h1>'
}));
```

### FunctionLoader

The [FunctionLoader](docs/api.md#functionloader) uses a custom function to
return template source for a template name:

```javascript
function loader (name) {
  // Any logic you like to get template source!
  return '<h1>My Template</h1>';
}
const env = new govjucks.Environment(new govjucks.FunctionLoader(loader));
```

### PackageLoader

The [PackageLoader](docs/api.md#packageloader) is similar to the
NodeResolveLoader, except it will only load templates from a specific package:

```javascript
const loader = new govjucks.PackageLoader('govuk-frontend', 'dist');

// ./node_modules/govuk-frontend/dist/govuk/components/button/macro.njk
loader.getSource('govuk/components/button/macro.njk');
```

### PrefixLoader

Use the [PrefixLoader](docs/api.md#prefixloader) to assign a prefix to other
loaders, this allows you to use multiple loaders which may contain templates
with the same name made distinct by the configured prefix. For example:

```javascript
const loader = new PrefixLoader({
  app1: new FileSystemLoader(['./some-app/views']),
  app2: new FileSystemLoader(['./another-app/src/views'])
});

const app1Page = loader.getSource('app1/page.njk');
const app2Page = loader.getSource('app2/page.njk');
```

### New features

* Add DictLoader template loader similar to [jinja DictLoader](https://jinja.palletsprojects.com/en/stable/api/#jinja2.DictLoader). [#34](https://github.com/gunjam/govjucks/pull/34) @gunjam
* Add FunctionLoader template loader similar to [jinja FunctionLoader](https://jinja.palletsprojects.com/en/stable/api/#jinja2.FunctionLoader). [#35](https://github.com/gunjam/govjucks/pull/35) @gunjam
* Add PackageLoader template loader similar to [jinja PackageLoader](https://jinja.palletsprojects.com/en/stable/api/#jinja2.PackageLoader). [#42](https://github.com/gunjam/govjucks/pull/42) @gunjam
* Add PrefixLoader template loader similar to [jinja PrefixLoader](https://jinja.palletsprojects.com/en/stable/api/#jinja2.PrefixLoader). [#41](https://github.com/gunjam/govjucks/pull/41) @gunjam

### Fixes
* Only allow templates to be loaded from configured file paths and below, not outside it. [#48](https://github.com/gunjam/govjucks/pull/48) @gunjam

## v0.3.1

Revert inline if change as it has a breaking effect on existing templates, will restore in a
future breaking release version.

### Reverted

* Inline `if` with no `else` should return `undefined` when the expression is falsy, matching the [Jinja if behavior](https://jinja.palletsprojects.com/en/stabl

## v0.3.0

Govjucks now supports trailing commas in object and array literals, meaning the
compiler will no longer error. No more confusing errors if you have one comma
too many when using complex config objects in
[GOV.UK Frontend](https://github.com/alphagov/govuk-frontend) component macros.

All Govjucks filters now consistently support dot paths if they have attribute
parameters. For example:

```jinja
{% set items = [{ item: { price: 10 } }, { item: { price: 20 } }] %}
{{ items | sum("item.price") }}
```

Will output:

```
30
```

Documentation has been added for the `in` operator, and it now supports `Map`s
and `Set`s.

```jinja
{% if "value" in mySet %}
  value in Set
{% elif "key" in myMap %}
  key in Map
{% endif %}
```

Finally, the follow 3 Nunjucks issues have been fixed in Govjucks:
* Nested macro call with caller() misses context [mozilla#1469](https://github.com/mozilla/nunjucks/issues/1469)
* Inline if should return undefined if there's no else [mozilla#1509](https://github.com/mozilla/nunjucks/issues/1509)
* fix in operator [mozilla#1451](https://github.com/mozilla/nunjucks/pull/1451)

### New features

* Consistently support dot paths in attribute arguments for all filters. [#26](https://github.com/gunjam/govjucks/pull/26) @gunjam
* Add support for trailing commas in array and object literals. [#25](https://github.com/gunjam/govjucks/pull/25) @gunjam
* Add support for Map and Set to `in` operator. [#22](https://github.com/gunjam/govjucks/pull/22) @gunjam

### Fixes
* `in` operator should return `false` rather than throw on `undefined` values, consistent with Jinja. [#22](https://github.com/gunjam/govjucks/pull/22) @gunjam
* Inline `if` with no `else` should return `undefined` when the expression is falsy, matching the [Jinja if behavior](https://jinja.palletsprojects.com/en/stable/templates/#if-expression). [#19](https://github.com/gunjam/govjucks/pull/19) @gunjam
* Macro can overwrite the caller function body in another macro. [#20](https://github.com/gunjam/govjucks/pull/20) @gunjam

## v0.2.0

This release adds new filters and tests to close the feature parity gap between govjucks and Jinja.

9 new filters:

* [`map`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#map)
* [`filesizeformat`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#filesizeformat)
* [`format`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#format)
* [`xmlattr`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#xmlattr)
* [`min`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#min)
* [`max`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#max)
* [`tojson`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#tojson)
* [`unique`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#unique)

8 new tests and new [test documentation](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#builtin-tests).

* [`boolean`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#boolean)
* [`false`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#false) 
* [`filter`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#filter-1) 
* [`float`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#float-1) 
* [`in`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#in)  
* [`integer`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#integer) 
* [`test`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#test) 
* [`true`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#true)  

New lorem ipsum text generating global function [`lipsum`](https://github.com/gunjam/govjucks/blob/master/docs/templating.md#lipsumn5-htmltrue-min20-max100).

### New features

* Adding map filter based on the [Jinja implementation](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.map). [#8](https://github.com/gunjam/govjucks/pull/8) @gunjam
* Added support for passing tests into the selectattr and rejectattr filters. This brings it inline with the [Jinja implementation](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.selectattr). [#9](https://github.com/gunjam/govjucks/pull/9) @gunjam
* Adding a file size format filter which matches the [Jinja implementation](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.filesizeformat). [#10](https://github.com/gunjam/govjucks/pull/10) @gunjam
* Adding a printf style format filter, like [Jinja](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.format).
  Maps directly to the [Node.js format util](https://nodejs.org/docs/latest-v24.x/api/util.html#utilformatformat-args),
  so may not behave exactly like the python equivalent. [#11](https://github.com/gunjam/govjucks/pull/11) @gunjam
* Adding xmlattr filter that matches the [Jinja implementation](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.xmlattr). [#12](https://github.com/gunjam/govjucks/pull/12) @gunjam
* Adding min & max filters which match the [Jinja min](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.min)
  and [Jinja max](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.max) versions. [#14](https://github.com/gunjam/govjucks/pull/14) @gunjam
* Adding tojson filter based on the [Jinja implementation](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.tojson). [#15](https://github.com/gunjam/govjucks/pull/15) @gunjam
* Added unique filter based on the [Jinja implementation](https://jinja.palletsprojects.com/en/stable/templates/#jinja-filters.tojson). [#16](https://github.com/gunjam/govjucks/pull/16) @gunjam
* Added lipsum global function based on the [Jinja implementation](https://jinja.palletsprojects.com/en/stable/templates/#jinja-globals.lipsum). [#18](https://github.com/gunjam/govjucks/pull/18) @gunjam
* Add alias of `count` to `length` filter. [#21](https://github.com/gunjam/govjucks/pull/21) @gunjam
* Added tests that are in Jinja but missing from nunjucks. Add missing test documentation. [#17](https://github.com/gunjam/govjucks/pull/17) @gunjam

## v0.1.0 (First release)

This is the first release since forking nunjucks, a lot of work has been done
all over the codebase, so some things may be broken! (All tests pass!)

The primary focus of the initial refactoring was performance, and govjucks
should be around 5x faster than nunjucks (benchmarking based on rendering the
["start-page"](https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend-review/src/views/full-page-examples/start-page/index.njk) example from GOV.UK's
[govuk-frontend](https://github.com/alphagov/govuk-frontend) repo):

```rust
clk: ~3.13 GHz
cpu: Apple M1 Pro
runtime: node 24.13.0 (arm64-darwin)

benchmark                   avg (min … max) p75 / p99    (min … top 1%)
------------------------------------------- -------------------------------
nunjucks                     220.45 µs/iter 211.25 µs █▃
                      (167.71 µs … 3.83 ms) 866.08 µs ██
                    ( 34.73 kb …   9.08 mb) 274.56 kb ██▆▃▂▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁

govjucks                      42.31 µs/iter  38.75 µs  █
                       (33.67 µs … 4.12 ms)  86.29 µs ▇█
                    (160.00  b …   6.46 mb) 117.78 kb ███▄▃▂▁▁▁▁▁▁▁▂▂▁▁▁▁▁▁

summary
  govjucks
   5.21x faster than nunjucks
```

### Breaking changes (vs nunjucks)

* Dropped support for all node version < 20.19.0
* Currently not supporting browsers, this support may return
