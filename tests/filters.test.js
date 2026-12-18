'use strict';

const assert = require('node:assert/strict');
const { describe, it } = require('node:test');
const { format } = require('node:util');
const { equal, finish, render } = require('./util');
const filters = require('../src/filters');
const lib = require('../src/lib');
const r = require('../src/runtime');

describe('filter', () => {
  it('abs', (t, done) => {
    equal('{{ -3|abs }}', '3');
    equal('{{ -3.456|abs }}', '3.456');
    finish(done);
  });

  it('batch', (t, done) => {
    equal(
      [
        '{% for a in [1,2,3,4,5,6]|batch(2) %}',
        '-{% for b in a %}',
        '{{ b }}',
        '{% endfor %}-',
        '{% endfor %}'].join(''),
      '-12--34--56-');

    // batch under count
    equal(
      [
        '{% for a in [1,2,3,4,5,6]|batch(7) %}',
        '-{% for b in a %}',
        '{{ b }}',
        '{% endfor %}-',
        '{% endfor %}'].join(''),
      '-123456-');

    // batch with remainder
    equal(
      [
        '{% for a in [1,2,3,4,5,6]|batch(4) %}',
        '-{% for b in a %}',
        '{{ b }}',
        '{% endfor %}-',
        '{% endfor %}'].join(''),
      '-1234--56-');

    // batch with remainder filled
    equal(
      [
        '{% for a in [1,2,3,4,5,6]|batch(4, 0) %}',
        '-{% for b in a %}',
        '{{ b }}',
        '{% endfor %}-',
        '{% endfor %}'].join(''),
      '-1234--5600-');

    finish(done);
  });

  it('capitalize', (t, done) => {
    equal('{{ "foo" | capitalize }}', 'Foo');
    equal('{{ str | capitalize }}', {
      str: r.markSafe('foo')
    }, 'Foo');
    equal('{{ undefined | capitalize }}', '');
    equal('{{ null | capitalize }}', '');
    equal('{{ nothing | capitalize }}', '');
    finish(done);
  });

  it('center', (t, done) => {
    equal('{{ "fooo" | center }}',
      lib.repeat(' ', 38) + 'fooo' +
      lib.repeat(' ', 38));

    equal('{{ str | center }}',
      { str: r.markSafe('fooo') },
      lib.repeat(' ', 38) + 'fooo' + lib.repeat(' ', 38));

    equal('{{ undefined | center }}',
      lib.repeat(' ', 40) + '' +
      lib.repeat(' ', 40));

    equal('{{ null | center }}',
      lib.repeat(' ', 40) + '' +
      lib.repeat(' ', 40));

    equal('{{ nothing | center }}',
      lib.repeat(' ', 40) + '' +
      lib.repeat(' ', 40));

    equal('{{ "foo" | center }}',
      lib.repeat(' ', 38) + 'foo' +
      lib.repeat(' ', 39));
    finish(done);
  });

  it('default', (t, done) => {
    equal('{{ undefined | default("foo") }}', 'foo');
    equal('{{ bar | default("foo") }}', {
      bar: null
    }, '');
    equal('{{ false | default("foo") }}', 'false');
    equal('{{ false | default("foo", true) }}', 'foo');
    equal('{{ bar | default("foo") }}', 'foo');
    equal('{{ "bar" | default("foo") }}', 'bar');
    finish(done);
  });

  it('dump', () => {
    equal('{{ [\'a\', 1, {b: true}] | dump  }}',
      '[&#34;a&#34;,1,{&#34;b&#34;:true}]');
    equal('{{ [\'a\', 1, {b: true}] | dump(2) }}',
      '[\n  &#34;a&#34;,\n  1,\n  {\n    &#34;b&#34;: true\n  }\n]');
    equal('{{ [\'a\', 1, {b: true}] | dump(4) }}',
      '[\n    &#34;a&#34;,\n    1,\n    {\n        &#34;b&#34;: true\n    }\n]');
    equal('{{ [\'a\', 1, {b: true}] | dump(\'\t\') }}',
      '[\n\t&#34;a&#34;,\n\t1,\n\t{\n\t\t&#34;b&#34;: true\n\t}\n]');
  });

  it('escape', () => {
    equal(
      '{{ "<html>\\\\" | escape }}', {},
      { autoescape: false },
      '&lt;html&gt;&#92;');
  });

  it('escape skip safe', () => {
    equal('{{ "<html>" | safe | escape }}', {},
      { autoescape: false },
      '<html>');
  });

  it('should not double escape strings', () => {
    equal('{{ "<html>" | escape | escape }}', {},
      { autoescape: false },
      '&lt;html&gt;');
  });

  it('should not double escape with autoescape on', () => {
    equal('{% set val = "<html>" | escape %}{{ val }}', {},
      { autoescape: true },
      '&lt;html&gt;');
  });

  it('should work with non-string values', () => {
    equal(
      '{{ foo | escape }}',
      { foo: ['<html>'] },
      { autoescape: false },
      '&lt;html&gt;');

    equal(
      '{{ foo | escape }}',
      { foo: { toString: () => '<html>' } },
      { autoescape: false },
      '&lt;html&gt;');

    equal('{{ foo | escape }}',
      { foo: null },
      { autoescape: false },
      '');
  });

  it('should not escape safe strings with autoescape on', () => {
    equal(
      '{{ "<html>" | safe | escape }}', {},
      { autoescape: true },
      '<html>');

    equal(
      '{% set val = "<html>" | safe | e %}{{ val }}', {},
      { autoescape: true },
      '<html>');
  });

  it('should keep strings escaped after they have been escaped', () => {
    equal(
      '{% set val = "<html>" | e | safe %}{{ val }}', {},
      { autoescape: false },
      '&lt;html&gt;');
  });

  it('dictsort', (t, done) => {
    // no real foolproof way to test that a js obj has been transformed
    // from unsorted -> sorted, as its enumeration ordering is undefined
    // and might fluke being sorted originally .. lets just init with some
    // jumbled keys

    // no params - should be case insensitive, by key
    equal(
      '{% for item in items | dictsort %}' +
      '{{ item[0] }}{% endfor %}',
      {
        items: {
          e: 1,
          d: 2,
          c: 3,
          a: 4,
          f: 5,
          b: 6
        }
      },
      'abcdef');

    // case sensitive = true
    equal(
      '{% for item in items | dictsort(true) %}{{ item[0] }},{% endfor %}', {
        items: {
          ABC: 6,
          ABc: 5,
          Abc: 1,
          abc: 2
        }
      },
      'ABC,ABc,Abc,abc,');
    equal(
      '{% for item in items | dictsort(case_sensitive=true) %}{{ item[0] }},{% endfor %}', {
        items: {
          ABC: 6,
          ABc: 5,
          Abc: 1,
          abc: 2
        }
      },
      'ABC,ABc,Abc,abc,');

    // use values for sort
    equal(
      '{% for item in items | dictsort(false, "value") %}{{ item[0] }}{% endfor %}', {
        items: {
          a: 6,
          b: 5,
          c: 1,
          d: 2
        }
      },
      'cdba');
    equal(
      '{% for item in items | dictsort(by="value") %}{{ item[0] }}{% endfor %}', {
        items: {
          a: 6,
          b: 5,
          c: 1,
          d: 2
        }
      },
      'cdba');

    // reverse
    equal(
      '{% for item in items | dictsort(false, "value", true) %}{{ item[0] }}{% endfor %}', {
        items: {
          a: 6,
          b: 5,
          c: 1,
          d: 2
        }
      },
      'abdc');
    equal(
      '{% for item in items | dictsort(reverse=true) %}{{ item[0] }}{% endfor %}', {
        items: {
          a: 6,
          b: 5,
          c: 1,
          d: 2
        }
      },
      'dcba');

    finish(done);
  });

  it('filesizeformat', (t, done) => {
    // Decimal
    equal('{{ size | filesizeformat }}', { size: 1 }, '1 B');
    equal('{{ size | filesizeformat }}', { size: 999 }, '999 B');
    equal('{{ size | filesizeformat }}', { size: 1_000 }, '1.0 kB');
    equal('{{ size | filesizeformat }}', { size: 1_000 * 1_000 }, '1.0 MB');
    equal('{{ size | filesizeformat }}', { size: 1_000 * 1_000 * 1_000 }, '1.0 GB');
    equal('{{ size | filesizeformat }}', { size: 1_000 * 1_000 * 1_000 * 1_000 }, '1.0 TB');
    equal('{{ size | filesizeformat }}', { size: 1_000 * 1_000 * 1_000 * 1_000 * 1_000 }, '1.0 PB');
    equal('{{ size | filesizeformat }}', { size: 1_000 * 1_000 * 1_000 * 1_000 * 1_000 * 1_000 }, '1.0 EB');
    equal('{{ size | filesizeformat }}', { size: 1_000 * 1_000 * 1_000 * 1_000 * 1_000 * 1_000 * 1_000 }, '1.0 ZB');
    equal('{{ size | filesizeformat }}', { size: 1_000 * 1_000 * 1_000 * 1_000 * 1_000 * 1_000 * 1_000 * 1_000 }, '1.0 YB');
    equal('{{ size | filesizeformat }}', { size: 1_500 * 1_000 * 1_000 }, '1.5 GB');

    // Binary
    equal('{{ size | filesizeformat(true) }}', { size: 1 }, '1 B');
    equal('{{ size | filesizeformat(true) }}', { size: 1_023 }, '1023 B');
    equal('{{ size | filesizeformat(true) }}', { size: 1_024 }, '1.0 KiB');
    equal('{{ size | filesizeformat(true) }}', { size: 1_024 * 1_024 }, '1.0 MiB');
    equal('{{ size | filesizeformat(true) }}', { size: 1_024 * 1_024 * 1_024 }, '1.0 GiB');
    equal('{{ size | filesizeformat(true) }}', { size: 1_024 * 1_024 * 1_024 * 1_024 }, '1.0 TiB');
    equal('{{ size | filesizeformat(true) }}', { size: 1_024 * 1_024 * 1_024 * 1_024 * 1_024 }, '1.0 PiB');
    equal('{{ size | filesizeformat(true) }}', { size: 1_024 * 1_024 * 1_024 * 1_024 * 1_024 * 1_024 }, '1.0 EiB');
    equal('{{ size | filesizeformat(true) }}', { size: 1_024 * 1_024 * 1_024 * 1_024 * 1_024 * 1_024 * 1_024 }, '1.0 ZiB');
    equal('{{ size | filesizeformat(true) }}', { size: 1_024 * 1_024 * 1_024 * 1_024 * 1_024 * 1_024 * 1_024 * 1_024 }, '1.0 YiB');
    equal('{{ size | filesizeformat(true) }}', { size: 1_536 * 1_024 * 1_024 }, '1.5 GiB');

    // String
    equal('{{ size | filesizeformat }}', { size: '1000' }, '1.0 kB');
    equal('{{ size | filesizeformat(true) }}', { size: '1024' }, '1.0 KiB');

    finish(done);
  });

  it('first', (t, done) => {
    equal('{{ [1,2,3] | first }}', '1');
    finish(done);
  });

  it('float', () => {
    equal('{{ "3.5" | float }}', '3.5');
    equal('{{ "0" | float }}', '0');
  });

  it('forceescape', (t, done) => {
    equal('{{ str | forceescape }}', { str: r.markSafe('<html>') }, '&lt;html&gt;');
    equal('{{ "<html>" | safe | forceescape }}', '&lt;html&gt;');
    finish(done);
  });

  it('format', (t, done) => {
    equal('{{ "%s, %s!" | format(greeting, name) }}', { greeting: 'Hello', name: 'World' }, 'Hello, World!');
    assert.equal(filters.format, format);
    finish(done);
  });

  it('int', () => {
    equal('{{ "3.5" | int }}', '3');
    equal('{{ "0" | int }}', '0');
    equal('{{ "foobar" | int("42") }}', '42');
    equal('{{ "0x4d32" | int(base=16) }}', '19762');
    equal('{{ "011" | int(base=8) }}', '9');
  });

  it('int (default value)', () => {
    equal('{{ "bob" | int("cat") }}', 'cat');
  });

  it('float (default value)', () => {
    equal('{{ "bob" | float("cat") }}', 'cat');
  });

  it('groupby', (t, done) => {
    const namesContext = {
      items: [{
        name: 'james',
        type: 'green'
      },
      {
        name: 'john',
        type: 'blue'
      },
      {
        name: 'jim',
        type: 'blue'
      },
      {
        name: 'jessie',
        type: 'green'
      }]
    };
    equal(
      '{% for type, items in items | groupby("type") %}' +
      ':{{ type }}:' +
      '{% for item in items %}' +
      '{{ item.name }}' +
      '{% endfor %}' +
      '{% endfor %}',
      namesContext,
      ':green:jamesjessie:blue:johnjim');

    equal(
      '{% for type, items in items | groupby("type") %}' +
      ':{{ type }}:' +
      '{% for item in items %}' +
      '{{ item.name }}' +
      '{% endfor %}' +
      '{% endfor %}',
      {
        items: [{
          name: 'james',
          type: 'green'
        },
        {
          name: 'john',
          type: 'blue'
        },
        {
          name: 'jim',
          type: 'blue'
        },
        {
          name: 'jessie',
          color: 'green'
        }]
      },
      ':green:james:blue:johnjim:undefined:jessie');

    equal(
      '{% for year, posts in posts | groupby("date.year") %}' +
      ':{{ year }}:' +
      '{% for post in posts %}' +
      '{{ post.title }}' +
      '{% endfor %}' +
      '{% endfor %}',
      {
        posts: [
          {
            date: {
              year: 2019
            },
            title: 'Post 1'
          },
          {
            date: {
              year: 2018
            },
            title: 'Post 2'
          },
          {
            date: {
              year: 2019
            },
            title: 'Post 3'
          }
        ]
      },
      ':2018:Post 2:2019:Post 1Post 3');

    equal(
      '{% for year, posts in posts | groupby("date.year") %}' +
      ':{{ year }}:' +
      '{% for post in posts %}' +
      '{{ post.title }}' +
      '{% endfor %}' +
      '{% endfor %}',
      {
        posts: [
          {
            date: {
              year: 2019
            },
            title: 'Post 1'
          },
          {
            date: {
              year: 2018
            },
            title: 'Post 2'
          },
          {
            meta: {
              month: 2
            },
            title: 'Post 3'
          }
        ]
      },
      ':2018:Post 2:2019:Post 1:undefined:Post 3');

    equal(
      '{% for type, items in items | groupby({}) %}' +
      ':{{ type }}:' +
      '{% for item in items %}' +
      '{{ item.name }}' +
      '{% endfor %}' +
      '{% endfor %}',
      namesContext,
      ':undefined:jamesjohnjimjessie'
    );

    const undefinedTemplate = (
      '{% for type, items in items | groupby("a.b.c") %}' +
      ':{{ type }}:' +
      '{% for item in items %}' +
      '{{ item.name }}' +
      '{% endfor %}' +
      '{% endfor %}'
    );
    equal(
      undefinedTemplate,
      namesContext,
      ':undefined:jamesjohnjimjessie'
    );

    assert.throws(() => {
      render(
        undefinedTemplate,
        namesContext,
        {
          throwOnUndefined: true
        }
      );
    }, { message: /groupby: attribute "a\.b\.c" resolved to undefined/ });

    finish(done);
  });

  it('indent', (t, done) => {
    equal('{{ "one\ntwo\nthree" | indent }}',
      'one\n    two\n    three');
    equal('{{ "one\ntwo\nthree" | indent(2) }}',
      'one\n  two\n  three');
    equal('{{ "one\ntwo\nthree" | indent(2, true) }}',
      '  one\n  two\n  three');

    equal('{{ str | indent }}', {
      str: r.markSafe('one\ntwo\nthree')
    }, 'one\n    two\n    three');

    equal('{{ "\n\n\n" | indent(2, false, false) }}',
      '\n\n\n');
    equal('{{ "\n\n\n" | indent(2, false, true) }}',
      '\n  \n  \n  ');
    equal('{{ "\n\n\n" | indent(2, true, true) }}',
      '  \n  \n  \n  ');

    equal('{{ "" | indent }}', '');
    equal('{{ undefined | indent }}', '');
    equal('{{ undefined | indent(2) }}', '');
    equal('{{ undefined | indent(2, true) }}', '');

    equal('{{ null | indent }}', '');
    equal('{{ null | indent(2) }}', '');
    equal('{{ null | indent(2, true) }}', '');

    equal('{{ nothing | indent }}', '');
    equal('{{ nothing | indent(2) }}', '');
    equal('{{ nothing | indent(2, true) }}', '');
    finish(done);
  });

  it('join', (t, done) => {
    equal('{{ items | join }}',
      {
        items: [1, 2, 3]
      },
      '123');

    equal('{{ items | join(",") }}',
      {
        items: ['foo', 'bar', 'bear']
      },
      'foo,bar,bear');

    equal('{{ items | join(",", "name") }}',
      {
        items: [{
          name: 'foo'
        },
        {
          name: 'bar'
        },
        {
          name: 'bear'
        }]
      },
      'foo,bar,bear');

    equal('{{ items | join(",", "name.first") }}',
      {
        items: [{
          name: {
            first: 'foo'
          }
        },
        {
          name: {
            first: 'bar'
          }
        },
        {
          name: {
            first: 'bear'
          }
        }]
      },
      'foo,bar,bear');
    finish(done);
  });

  it('last', (t, done) => {
    equal('{{ [1,2,3] | last }}', '3');
    finish(done);
  });

  describe('the length filter', () => {
    it('should return length of a list literal', () => {
      equal('{{ [1,2,3] | length }}', '3');
    });
    it('should output 0 for a missing context variable', () => {
      equal('{{ blah|length }}', '0');
    });
    it('should output string length for string variables', () => {
      equal('{{ str | length }}', {
        str: 'blah'
      }, '4');
    });
    it('should output string length for a SafeString variable', () => {
      equal('{{ str | length }}', {
        str: r.markSafe('<blah>')
      }, '6');
    });
    it('should output the correct length of a string created with new String()', () => {
      equal('{{ str | length }}', {
        str: new String('blah') // eslint-disable-line no-new-wrappers
      }, '4');
    });
    it('should output 0 for a literal "undefined"', () => {
      equal('{{ undefined | length }}', '0');
    });
    it('should output 0 for a literal "null"', () => {
      equal('{{ null | length }}', '0');
    });
    it('should output 0 for an Object with no properties', () => {
      equal('{{ obj | length }}', {
        obj: {}
      }, '0');
    });
    it('should output 1 for an Object with 1 property', () => {
      equal('{{ obj | length }}', {
        obj: {
          key: 'value'
        }
      }, '1');
    });
    it('should output the number of properties for a plain Object, not the value of its length property', () => {
      equal('{{ obj | length }}', {
        obj: {
          key: 'value',
          length: 5
        }
      }, '2');
    });
    it('should output the length of an array', () => {
      equal('{{ arr | length }}', {
        arr: [0, 1]
      }, '2');
    });
    it('should output the full length of a sparse array', () => {
      equal('{{ arr | length }}', {
        arr: [0,, 2]  // eslint-disable-line
      }, '3');
    });
    it('should output the length of an array created with "new Array"', () => {
      equal('{{ arr | length }}', {
        arr: new Array(0, 1) // eslint-disable-line no-array-constructor
      }, '2');
    });
    it('should output the length of an array created with "new Array" with user-defined properties', () => {
      const arr = new Array(0, 1); // eslint-disable-line no-array-constructor
      arr.key = 'value';
      equal('{{ arr | length }}', {
        arr
      }, '2');
    });
    it('should output the length of a Map', () => {
      /* global Map */
      let map;
      if (typeof Map === 'undefined') {
        this.skip();
      } else {
        map = new Map([['key1', 'value1'], ['key2', 'value2']]);
        map.set('key3', 'value3');
        equal('{{ map | length }}', {
          map
        }, '3');
      }
    });
    it('should output the length of a Set', () => {
      /* global Set */
      let set;
      if (typeof Set === 'undefined') {
        this.skip();
      } else {
        set = new Set(['value1']);
        set.add('value2');
        equal('{{ set | length }}', { set }, '2');
      }
    });
    it('should have alias of count', () => {
      equal('{{ str | count }}', {
        str: 'blah'
      }, '4');
    });
  });

  it('list', (t, done) => {
    const person = {
      name: 'Joe',
      age: 83
    };
    equal('{% for i in "foobar" | list %}{{ i }},{% endfor %}',
      'f,o,o,b,a,r,');
    equal('{% for pair in person | list %}{{ pair.key }}: {{ pair.value }} - {% endfor %}',
      {
        person
      }, 'name: Joe - age: 83 - ');
    equal('{% for i in [1, 2] | list %}{{ i }}{% endfor %}', '12');
    finish(done);
  });

  it('lower', (t, done) => {
    equal('{{ "fOObAr" | lower }}', 'foobar');
    equal('{{ str | lower }}', {
      str: r.markSafe('fOObAr')
    }, 'foobar');
    equal('{{ null | lower }}', '');
    equal('{{ undefined | lower }}', '');
    equal('{{ nothing | lower }}', '');
    finish(done);
  });

  describe('map', () => {
    it('filter', (t, done) => {
      equal('{{ titles | map("lower") | join(", ") }}', {
        titles: [
          'MY PAGE',
          'NEXT PAGE',
        ]
      }, 'my page, next page');

      equal('{{ titles | map("truncate", 3, true, "_") | join(", ")  }}', {
        titles: [
          'LOOOOOOOOOOOONG, LOOOOOOOOOOOONG',
          'LOOOOOOOOOOOONG, LOOOOOOOOOOOONG',
        ]
      }, 'LO_, LO_');

      assert.throws(() => render('{{ titles | map() }}', { titles: ['A'] }), {
        message: /Template render error: missing filter name/
      });

      finish(done);
    });

    it('attribute', (t, done) => {
      equal('{{ users | map(attribute="username") | join(", ") }}', {
        users: [
          { username: 'John' },
          { username: 'Jim' },
          { username: undefined }
        ]
      }, 'John, Jim, undefined');

      equal('{{ users | map(attribute="username", default="Anonymous") | join(", ") }}', {
        users: [
          { username: 'John' },
          { username: 'Jim' },
          {},
        ]
      }, 'John, Jim, Anonymous');

      equal('{{ users | map(attribute="user.name", default="Anonymous") | join(", ") }}', {
        users: [
          { user: { name: 'John' } },
          { user: { name: 'Jim' } },
          {},
        ]
      }, 'John, Jim, Anonymous');

      assert.throws(() => render('{{ users | map(default="Anonymous") | join(", ") }}', {
        users: [
          { username: 'John' },
          { username: 'Jim' },
          {},
        ]
      }), {
        message: /Template render error: missing "attribute" keyword argument/
      });

      finish(done);
    });
  });

  it('max', (t, done) => {
    // Numbers
    equal('{{ [5, 4, 1, 3, 8, 2] | max }}', '8');
    equal('{{ [5, 4.3, 1, 8.5, 8, 2] | max }}', '8.5');

    // Strings
    equal('{{ ["AC", "aa", "BB", "ba", "AB"] | max }}', 'BB');

    // Case-sensitive (a > A)
    equal('{{ ["AC", "aa", "BB", "ba", "AB"] | max(true) }}', 'ba');
    equal('{{ ["AC", "aa", "BB", "ba", "AB"] | max(case_sensitive=true) }}', 'ba');

    // Attribute
    equal('{{ data | max(false, "prop") | dump | safe }}', {
      data: [
        { prop: 5 },
        { prop: 4 },
        { prop: 1 },
        { prop: 3 },
        { prop: 8 },
        { prop: 2 }
      ]
    }, '{"prop":8}');
    equal('{{ data | max(attribute="prop") | dump | safe }}', {
      data: [
        { prop: 5 },
        { prop: 4 },
        { prop: 1 },
        { prop: 3 },
        { prop: 8 },
        { prop: 2 }
      ]
    }, '{"prop":8}');

    equal('{{ data | max(false, "prop") | dump | safe }}', {
      data: [
        { prop: 'AC' },
        { prop: 'aa' },
        { prop: 'BB' },
        { prop: 'ba' },
        { prop: 'AB' }
      ]
    }, '{"prop":"BB"}');
    equal('{{ data | max(attribute="prop") | dump | safe }}', {
      data: [
        { prop: 'AC' },
        { prop: 'aa' },
        { prop: 'BB' },
        { prop: 'ba' },
        { prop: 'AB' }
      ]
    }, '{"prop":"BB"}');
    equal('{{ data | max(attribute="nested.prop") | dump | safe }}', {
      data: [
        { nested: { prop: 'AC' } },
        { nested: { prop: 'aa' } },
        { nested: { prop: 'BB' } },
        { nested: { prop: 'ba' } },
        { nested: { prop: 'AB' } }
      ]
    }, '{"nested":{"prop":"BB"}}');

    finish(done);
  });

  it('min', (t, done) => {
    // Numbers
    equal('{{ [5, 4, 1, 3, 8, 2] | min }}', '1');
    equal('{{ [5, 4.3, 1, 8.5, 8, 2] | min }}', '1');

    // Strings
    equal('{{ ["AC", "aa", "BB", "ba", "AB"] | min }}', 'aa');

    // Case-sensitive (A < a)
    equal('{{ ["AC", "aa", "BB", "ba", "AB"] | min(true) }}', 'AB');
    equal('{{ ["AC", "aa", "BB", "ba", "AB"] | min(case_sensitive=true) }}', 'AB');

    // Attribute
    equal('{{ data | min(false, "prop") | dump | safe }}', {
      data: [
        { prop: 5 },
        { prop: 4 },
        { prop: 1 },
        { prop: 3 },
        { prop: 8 },
        { prop: 2 }
      ]
    }, '{"prop":1}');
    equal('{{ data | min(attribute="prop") | dump | safe }}', {
      data: [
        { prop: 5 },
        { prop: 4 },
        { prop: 1 },
        { prop: 3 },
        { prop: 8 },
        { prop: 2 }
      ]
    }, '{"prop":1}');

    equal('{{ data | min(false, "prop") | dump | safe }}', {
      data: [
        { prop: 'AC' },
        { prop: 'aa' },
        { prop: 'BB' },
        { prop: 'ba' },
        { prop: 'AB' }
      ]
    }, '{"prop":"aa"}');
    equal('{{ data | min(attribute="prop") | dump | safe }}', {
      data: [
        { prop: 'AC' },
        { prop: 'aa' },
        { prop: 'BB' },
        { prop: 'ba' },
        { prop: 'AB' }
      ]
    }, '{"prop":"aa"}');

    equal('{{ data | min(attribute="nested.prop") | dump | safe }}', {
      data: [
        { nested: { prop: 'AC' } },
        { nested: { prop: 'aa' } },
        { nested: { prop: 'BB' } },
        { nested: { prop: 'ba' } },
        { nested: { prop: 'AB' } }
      ]
    }, '{"nested":{"prop":"aa"}}');

    finish(done);
  });

  it('nl2br', (t, done) => {
    equal('{{ null | nl2br }}', '');
    equal('{{ undefined | nl2br }}', '');
    equal('{{ nothing | nl2br }}', '');
    equal('{{ str | nl2br }}', {
      str: r.markSafe('foo\r\nbar')
    }, 'foo<br>\nbar');
    equal('{{ str | nl2br }}', {
      str: r.markSafe('foo\nbar')
    }, 'foo<br>\nbar');
    equal('{{ str | nl2br }}', {
      str: r.markSafe('foo\n\nbar')
    }, 'foo<br>\n<br>\nbar');
    equal('{{ "foo\nbar" | nl2br }}', 'foo&lt;br&gt;\nbar');
    finish(done);
  });

  it('pprint', (t, done) => {
    const obj = {};
    obj.a = [obj];
    obj.b = {};
    obj.b.inner = obj.b;
    obj.b.obj = obj;

    // Node example
    equal('{{ val | pprint | safe }}', {
      val: obj
    }, `<ref *1> {
  a: [ [Circular *1] ],
  b: <ref *2> { inner: [Circular *2], obj: [Circular *1] }
}`);

    // Depth
    const deep = { a: { b: { c: [[1, 2], [3, 4]] } } };
    equal('{{ val | pprint }}', { val: deep }, '{ a: { b: { c: [Array] } } }');
    equal('{{ val | pprint(depth=4) }}', { val: deep }, `\
{
  a: {
    b: { c: [ [ 1, 2 ], [ 3, 4 ] ] }
  }
}`);

    // Max array length
    const arr = Array.from({ length: 200 }).fill(1);
    equal('{{ val | pprint }}', { val: arr }, `\
[
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1,
  ... 100 more items
]`);
    equal('{{ val | pprint(max_array_length=105) }}', { val: arr }, `\
[
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1,
  ... 95 more items
]`);

    // Max string length
    equal('{{ val | pprint | safe }}',
      { val: 'a'.repeat(20_000) },
      `'${'a'.repeat(10_000)}'... 10000 more characters`
    );
    equal('{{ val | pprint(max_string_length=10) | safe }}',
      { val: 'a'.repeat(200) },
      "'aaaaaaaaaa'... 190 more characters"
    );

    // Break length
    equal('{{ val | pprint(break_length=30) }}', { val: arr }, `\
[
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  ... 100 more items
]`);

    // Compact
    equal('{{ val | pprint(compact=false) | safe }}', {
      val: obj
    }, `<ref *1> {
  a: [
    [Circular *1]
  ],
  b: <ref *2> {
    inner: [Circular *2],
    obj: [Circular *1]
  }
}`);

    finish(done);
  });

  it('random', (t, done) => {
    let i;
    for (i = 0; i < 100; i++) {
      render('{{ [1,2,3,4,5,6,7,8,9] | random }}', (_, res) => {
        const val = parseInt(res, 10);
        assert.ok(val >= 1);
        assert.ok(val <= 9);
      });
    }

    finish(done);
  });

  it('reject', (t, done) => {
    const context = {
      numbers: [0, 1, 2, 3, 4, 5]
    };

    equal('{{ numbers | reject("odd") | join }}', context, '024');

    equal('{{ numbers | reject("even") | join }}', context, '135');

    equal('{{ numbers | reject("divisibleby", 3) | join }}', context, '1245');

    equal('{{ numbers | reject() | join }}', context, '0');

    finish(done);
  });

  it('rejectattr', (t, done) => {
    const foods = [{
      tasty: true
    }, {
      tasty: false
    }, {
      tasty: true
    }];
    equal('{{ foods | rejectattr("tasty") | length }}', {
      foods
    }, '1');

    const people = [{
      age: 30
    }, {
      age: 21
    }, {
      age: 23
    }];
    equal('{{ people | rejectattr("age", "odd") | length }}', {
      people
    }, '1');

    const people2 = [{
      stats: { age: 30 }
    }, {
      stats: { age: 21 }
    }, {
      stats: { age: 23 }
    }];
    equal('{{ people | rejectattr("stats.age", "odd") | dump | safe }}', {
      people: people2
    }, '[{"stats":{"age":30}}]');

    finish(done);
  });

  it('select', (t, done) => {
    const context = {
      numbers: [0, 1, 2, 3, 4, 5]
    };

    equal('{{ numbers | select("odd") | join }}', context, '135');

    equal('{{ numbers | select("even") | join }}', context, '024');

    equal('{{ numbers | select("divisibleby", 3) | join }}', context, '03');

    equal('{{ numbers | select() | join }}', context, '12345');

    finish(done);
  });

  it('selectattr', (t, done) => {
    const foods = [{
      tasty: true
    }, {
      tasty: false
    }, {
      tasty: true
    }];
    equal('{{ foods | selectattr("tasty") | length }}', {
      foods
    }, '2');

    const people = [{
      age: 30
    }, {
      age: 21
    }, {
      age: 23
    }];
    equal('{{ people | selectattr("age", "odd") | length }}', {
      people
    }, '2');

    const people2 = [{
      stats: { age: 30 }
    }, {
      stats: { age: 21 }
    }, {
      stats: { age: 23 }
    }];
    equal('{{ people | selectattr("stats.age", "odd") | dump | safe }}', {
      people: people2
    }, '[{"stats":{"age":21}},{"stats":{"age":23}}]');

    finish(done);
  });

  it('replace', (t, done) => {
    equal('{{ 123456 | replace("4", ".") }}', '123.56');
    equal('{{ 123456 | replace("4", ".") }}', '123.56');
    equal('{{ 12345.6 | replace("4", ".") }}', '123.5.6');
    equal('{{ 12345.6 | replace(4, ".") }}', '123.5.6');
    equal('{{ 12345.6 | replace("4", "7") }}', '12375.6');
    equal('{{ 12345.6 | replace(4, 7) }}', '12375.6');
    equal('{{ 123450.6 | replace(0, 7) }}', '123457.6');
    equal('{{ "aaabbbccc" | replace("", ".") }}', '.a.a.a.b.b.b.c.c.c.');
    equal('{{ "aaabbbccc" | replace(null, ".") }}', 'aaabbbccc');
    equal('{{ "aaabbbccc" | replace(undefined, ".") }}', 'aaabbbccc');
    equal('{{ "aaabbbccc" | replace({}, ".") }}', 'aaabbbccc');
    equal('{{ "aaabbbccc" | replace(true, ".") }}', 'aaabbbccc');
    equal('{{ "aaabbbccc" | replace(false, ".") }}', 'aaabbbccc');
    equal('{{ "aaabbbccc" | replace(["wrong"], ".") }}', 'aaabbbccc');
    equal('{{ "aaabbbccc" | replace("a", "x") }}', 'xxxbbbccc');
    equal('{{ "aaabbbccc" | replace("a", "x", 2) }}', 'xxabbbccc');
    equal('{{ "aaabbbbbccc" | replace("b", "y", 4) }}', 'aaayyyybccc');
    equal('{{ "aaabbbbbccc" | replace("", "") }}', 'aaabbbbbccc');
    equal('{{ "aaabbbbbccc" | replace("b", "") }}', 'aaaccc');
    equal('{{ "aaabbbbbccc" | replace("b", "", 4) }}', 'aaabccc');
    equal('{{ "aaabbbbbccc" | replace("ab", "y", 4) }}', 'aaybbbbccc');
    equal('{{ "aaabbbbbccc" | replace("b", "y", 4) }}', 'aaayyyybccc');
    equal('{{ "aaabbbbbccc" | replace("d", "y", 4) }}', 'aaabbbbbccc');
    equal('{{ "aaabbcccbbb" | replace("b", "y", 4) }}', 'aaayycccyyb');

    // Bad initial inputs
    equal('{{ undefined | replace("b", "y", 4) }}', '');
    equal('{{ null | replace("b", "y", 4) }}', '');
    equal('{{ {} | replace("b", "y", 4) }}', '[object Object]'); // End up with the object passed out of replace, then toString called on it
    equal('{{ [] | replace("b", "y", 4) }}', '');
    equal('{{ true | replace("rue", "afafasf", 4) }}', 'true');
    equal('{{ false | replace("rue", "afafasf", 4) }}', 'false');

    // Will result in an infinite loop if unbounded otherwise test will pass
    equal('{{ "<img src=" | replace("<img", "<img alt=val") | safe }}',
      '<img alt=val src=');
    equal('{{ "<img src=\\"http://www.example.com\\" />" | replace("<img", "replacement text") | safe }}',
      'replacement text src="http://www.example.com" />');

    // Regex
    equal('{{ "aabbbb" | replace(r/ab{2}/, "z") }}', 'azbb');
    equal('{{ "aaaAAA" | replace(r/a/i, "z") }}', 'zaaAAA');
    equal('{{ "aaaAAA" | replace(r/a/g, "z") }}', 'zzzAAA');
    equal('{{ "aaaAAA" | replace(r/a/gi, "z") }}', 'zzzzzz');
    equal('{{ str | replace("a", "x") }}', {
      str: r.markSafe('aaabbbccc')
    }, 'xxxbbbccc');

    // Copy safeness
    equal('{{ str | replace("p", "span") }}', {
      str: r.markSafe('<p>Hi</p>')
    }, '<span>Hi</span>');
    equal('{{ str | replace(r/p/g, "span") }}', {
      str: r.markSafe('<p>Hi</p>')
    }, '<span>Hi</span>');

    // Replacement string should be escaped if input string is safe.
    equal('{{ str | replace("$name", user) }}', {
      str: r.markSafe('<p>Hello, $name!</p>'),
      user: '<script>alert(1)</script>'
    }, '<p>Hello, &lt;script&gt;alert(1)&lt;/script&gt;!</p>');
    equal('{{ str | replace(r/[$]name/, user) }}', {
      str: r.markSafe('<p>Hello, $name!</p>'),
      user: '<script>alert(1)</script>'
    }, '<p>Hello, &lt;script&gt;alert(1)&lt;/script&gt;!</p>');

    // If both input and replacement are safe, we shouldn't escape anything.
    equal('{{ str | replace("$name", user) }}', {
      str: r.markSafe('<p>Hello, $name!</p>'),
      user: r.markSafe('<span>Hammond Eggs</span>')
    }, '<p>Hello, <span>Hammond Eggs</span>!</p>');
    equal('{{ str | replace(r/[$]name/, user) }}', {
      str: r.markSafe('<p>Hello, $name!</p>'),
      user: r.markSafe('<span>Hammond Eggs</span>')
    }, '<p>Hello, <span>Hammond Eggs</span>!</p>');

    finish(done);
  });

  it('reverse', (t, done) => {
    equal('{{ "abcdef" | reverse }}', 'fedcba');
    equal('{% for i in [1, 2, 3, 4] | reverse %}{{ i }}{% endfor %}', '4321');
    finish(done);
  });

  it('round', (t, done) => {
    equal('{{ 4.5 | round }}', '5');
    equal('{{ 4.5 | round(0, "floor") }}', '4');
    equal('{{ 4.12345 | round(4) }}', '4.1235');
    equal('{{ 4.12344 | round(4) }}', ('4.1234'));
    finish(done);
  });

  it('slice', (t, done) => {
    const tmpl = '{% for items in arr | slice(3) %}' +
      '--' +
      '{% for item in items %}' +
      '{{ item }}' +
      '{% endfor %}' +
      '--' +
      '{% endfor %}';

    equal(tmpl,
      {
        arr: [1, 2, 3, 4, 5, 6, 7, 8, 9]
      },
      '--123----456----789--');

    equal(tmpl,
      {
        arr: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
      },
      '--1234----567----8910--');

    finish(done);
  });

  it('sum', (t, done) => {
    equal('{{ items | sum }}',
      {
        items: [1, 2, 3]
      },
      '6');

    equal('{{ items | sum("value") }}',
      {
        items: [{
          value: 1
        },
        {
          value: 2
        },
        {
          value: 3
        }]
      },
      '6');

    equal('{{ items | sum("value", 10) }}',
      {
        items: [
          { value: 1 },
          { value: 2 },
          { value: 3 }
        ]
      },
      '16');

    equal('{{ items | sum("value.num", 10) }}',
      {
        items: [
          { value: { num: 1 } },
          { value: { num: 2 } },
          { value: { num: 3 } }
        ]
      },
      '16');

    finish(done);
  });

  it('sort', (t, done) => {
    equal('{% for i in [3,5,2,1,4,6] | sort %}{{ i }}{% endfor %}',
      '123456');

    equal('{% for i in ["fOo", "Foo"] | sort %}{{ i }}{% endfor %}',
      'fOoFoo');

    equal('{% for i in [1,6,3,7] | sort(true) %}{{ i }}{% endfor %}',
      '7631');

    equal('{% for i in ["fOo", "Foo"] | sort(false, true) %}{{ i }}{% endfor %}',
      'FoofOo');

    equal('{% for item in items | sort(false, false, "name") %}{{ item.name }}{% endfor %}',
      {
        items: [
          { name: 'james' },
          { name: 'fred' },
          { name: 'john' }
        ]
      },
      'fredjamesjohn');

    equal('{% for i in [ {n:3},{n:5},{n:2},{n:1},{n:4},{n:6}] | sort(attribute="n") %}{{ i.n }}{% endfor %}',
      '123456');

    const nestedAttributeSortTemplate = '{% for item in items | sort(attribute="meta.age") %}{{ item.name }}{% endfor %}';
    equal(
      nestedAttributeSortTemplate,
      {
        items: [
          { name: 'james', meta: { age: 25 } },
          { name: 'fred', meta: { age: 18 } },
          { name: 'john', meta: { age: 19 } }
        ]
      },
      'fredjohnjames'
    );

    assert.throws(() => {
      render(
        nestedAttributeSortTemplate,
        {
          items: [
            { name: 'james', meta: { age: 25 } },
            { name: 'fred', meta: { age: 18 } },
            { name: 'john', meta: { title: 'Developer' } }
          ]
        },
        {
          throwOnUndefined: true
        }
      );
    }, { message: /sort: attribute "meta\.age" resolved to undefined/ });

    finish(done);
  });

  it('string', (t, done) => {
    equal('{% for i in 1234 | string | list %}{{ i }},{% endfor %}',
      '1,2,3,4,');
    finish(done);
  });

  it('striptags', (t, done) => {
    equal('{{ html | striptags }}', {
      html: '<foo>bar'
    }, 'bar');
    equal('{{ html | striptags }}',
      {
        html: '  <p>an  \n <a href="#">example</a> link</p>\n<p>to a webpage</p> ' +
          '<!-- <p>and some comments</p> -->  '
      },
      'an example link to a webpage');

    // Immediate space after "<" is not a valid tag, don't strip
    equal('{{ html | striptags }}', {
      html: 'example text < p> < div>'
    }, 'example text &lt; p&gt; &lt; div&gt;');

    // Single chevron
    equal('{{ html | striptags }}', {
      html: ' < '
    }, '&lt;');

    // Trim
    equal('{{ html | striptags }}', {
      html: '  example text  '
    }, 'example text');
    equal('{{ html | striptags }}', {
      html: '\n\nexample text\n\n'
    }, 'example text');

    // Collapse spaces
    equal('{{ html | striptags }}', {
      html: 'example   text'
    }, 'example text');

    // Collapse spaces in not tags
    equal('{{ html | striptags }}', {
      html: 'example text <  p> <  div>'
    }, 'example text &lt; p&gt; &lt; div&gt;');

    // Collapse spaces into breaks (preserve line breaks)
    equal('{{ html | striptags(true) }}', {
      html: 'example \n text'
    }, 'example\ntext');

    // Collapse spaces into breaks, keep spaces without breaks
    equal('{{ html | striptags(true) }}', {
      html: 'example \n text test'
    }, 'example\ntext test');

    // Collapse breaks into a maximum of 2
    equal('{{ html | striptags(true) }}', {
      html: 'example \n\n\n\n text'
    }, 'example\n\ntext');

    // Copy safeness (output should not be escaped)
    equal('{{ html | safe | striptags }}', {
      html: 'example text <  p> <  div>'
    }, 'example text < p> < div>');

    // Quotes in attribute quotes
    equal('{{ html | striptags }}', {
      html: '<span class="foo \'bar\'">example</span> text '
    }, 'example text');

    // Collapse spaces across tags
    equal('{{ html | striptags }}', {
      html: '<a href=""> example <strong> text</strong> </a>'
    }, 'example text');

    // Closing chevron in attribute quotes
    equal('{{ html | striptags }}', {
      html: '<span class=">">example</span> text'
    }, 'example text');

    // Exclamation mark in attribute quotes (no comment start)
    equal('{{ html | striptags }}', {
      html: '<p style="color: red !important">test</p>'
    }, 'test');

    // Comment edge cases
    equal('{{ html | striptags }}', {
      html: '<p <!-- comment in tag -->test</p>'
    }, 'test');
    equal('{{ html | striptags }}', {
      html: ' <!-- -- -- > <!-- --> test <!-- -- - --> '
    }, 'test');

    equal('{{ undefined | striptags }}', '');
    equal('{{ null | striptags }}', '');
    equal('{{ nothing | striptags }}', '');
    equal('{{ html | striptags(true) }}',
      {
        html: '<div>\n  row1\nrow2  \n  <strong>row3</strong>\n</div>\n\n' +
          ' HEADER \n\n<ul>\n  <li>option  1</li>\n<li>option  2</li>\n</ul>'
      },
      'row1\nrow2\nrow3\n\nHEADER\n\noption 1\noption 2');
    finish(done);
  });

  it('title', (t, done) => {
    equal('{{ "foo bar baz" | title }}', 'Foo Bar Baz');
    equal('{{ str | title }}', {
      str: r.markSafe('foo bar baz')
    }, 'Foo Bar Baz');
    equal('{{ undefined | title }}', '');
    equal('{{ null | title }}', '');
    equal('{{ nothing | title }}', '');
    finish(done);
  });

  it('tojson', (t, done) => {
    equal('{{ "foo bar baz" | tojson }}', '"foo bar baz"');
    equal('{{ true | tojson }}', 'true');
    equal('{{ false | tojson }}', 'false');
    equal('{{ null | tojson }}', 'null');
    equal('{{ 5 | tojson }}', '5');
    equal('{{ undefined | tojson }}', '');
    equal('{{ nothing | tojson }}', '');
    equal('{{ [5, "test", true] | tojson }}', '[5,"test",true]');

    const obj = {
      property: 'value',
      nested: { property: 'value' }
    };
    equal('{{ obj | tojson }}', { obj }, '{"property":"value","nested":{"property":"value"}}');
    equal('{{ obj | tojson(2) }}', { obj }, `{
  "property": "value",
  "nested": {
    "property": "value"
  }
}`);

    // Escaping
    equal('{{ "& \' < >" | tojson }}', '"\\u0026 \\u0027 \\u003c \\u003e"');
    finish(done);
  });

  it('trim', (t, done) => {
    equal('{{ "  foo " | trim }}', 'foo');
    equal('{{ "aabcaafooabbc" | trim("abc") }}', 'foo');

    // Stop scanning at first non-matching left char
    equal('{{ "aabcaFafooabbc" | trim("abc") }}', 'Fafoo');

    // Stop scanning at first non-matching right char
    equal('{{ "aabcaafooaFbbc" | trim("abc") }}', 'fooaF');

    // Trim everything
    equal('{{ "            " | trim() }}', '');
    equal('{{ "abcabcabcabc" | trim("abc") }}', '');

    equal('{{ str | trim }}', {
      str: r.markSafe('  foo ')
    }, 'foo');
    finish(done);
  });

  it('truncate', (t, done) => {
    equal('{{ "foo bar baz qux" | truncate(9) }}', 'foo...');
    equal('{{ "foo bar baz qux" | truncate(9, true) }}', 'foo ba...');
    equal('{{ "foo bar baz qux" | truncate(11) }}', 'foo bar baz qux');
    equal('{{ "foo bar baz qux" | truncate(11, false, "...", 0) }}', 'foo bar...');

    // Jinja tests
    const data = 'foobar baz bar'.repeat(1000);
    equal('{{ data | truncate(15, true, "]]]") }}', { data }, 'foobar baz b]]]');
    equal('{{ data | truncate(15, false, "]]]") }}', { data }, 'foobar baz]]]');
    equal('{{ "foobar baz bar" | truncate(15) }}', 'foobar baz bar');

    // Short
    equal('{{ "foo bar baz" | truncate(9) }}', 'foo bar baz');
    equal('{{ "foo bar baz" | truncate(9, true) }}', 'foo bar baz');

    // End & length
    equal('{{ "Joel is a slug" | truncate(7, true) }}', 'Joel...');

    // Marksafe
    equal('{{ str | truncate(6, false, "...", 0) }}', {
      str: r.markSafe('fo> bar')
    }, 'fo>...');

    // Missing
    equal('{{ undefined | truncate(3) }}', '');
    equal('{{ undefined | truncate(6) }}', '');
    equal('{{ undefined | truncate(7) }}', '');
    equal('{{ undefined | truncate(5, true) }}', '');
    equal('{{ undefined | truncate(6, true, "?") }}', '');

    equal('{{ null | truncate(3) }}', '');
    equal('{{ null | truncate(6) }}', '');
    equal('{{ null | truncate(7) }}', '');
    equal('{{ null | truncate(5, true) }}', '');
    equal('{{ null | truncate(6, true, "?") }}', '');

    equal('{{ nothing | truncate(3) }}', '');
    equal('{{ nothing | truncate(6) }}', '');
    equal('{{ nothing | truncate(7) }}', '');
    equal('{{ nothing | truncate(5, true) }}', '');
    equal('{{ nothing | truncate(6, true, "?") }}', '');

    finish(done);
  });

  it('upper', (t, done) => {
    equal('{{ "foo" | upper }}', 'FOO');
    equal('{{ str | upper }}', {
      str: r.markSafe('foo')
    }, 'FOO');
    equal('{{ null | upper }}', '');
    equal('{{ undefined | upper }}', '');
    equal('{{ nothing | upper }}', '');
    finish(done);
  });

  it('unique', (t, done) => {
    equal('{{ ["b", "A", "a", "b"]|unique|join }}', 'bA');
    equal('{{ ["b", "A", "a", "b"]|unique(true)|join }}', 'bAa');
    equal('{{ items|unique(attribute="value")|dump|safe }}', {
      items: [
        { value: 3 },
        { value: 2 },
        { value: 4 },
        { value: 1 },
        { value: 2 }
      ]
    }, '[{"value":3},{"value":2},{"value":4},{"value":1}]');
    equal('{{ items|unique(attribute="nested.value")|dump|safe }}', {
      items: [
        { nested: { value: 3 } },
        { nested: { value: 2 } },
        { nested: { value: 4 } },
        { nested: { value: 1 } },
        { nested: { value: 2 } }
      ]
    }, '[{"nested":{"value":3}},{"nested":{"value":2}},{"nested":{"value":4}},{"nested":{"value":1}}]');
    equal('{{ items|unique(case_sensitive=true, attribute="value")|dump|safe }}', {
      items: [
        { value: 'c' },
        { value: 'B' },
        { value: 'd' },
        { value: 'a' },
        { value: 'a' },
        { value: 'b' }
      ],
    }, '[{"value":"c"},{"value":"B"},{"value":"d"},{"value":"a"},{"value":"b"}]');
    finish(done);
  });

  it('urlencode', (t, done) => {
    equal('{{ "&" | urlencode }}', '%26');
    equal('{{ arr | urlencode | safe }}', {
      arr: [[1, 2], ['&1', '&2']]
    }, '1=2&%261=%262');
    equal('{{ obj | urlencode | safe }}', {
      obj: {
        1: 2,
        '&1': '&2'
      }
    }, '1=2&%261=%262');
    finish(done);
  });

  it('urlencode - object without prototype', (t, done) => {
    const obj = Object.create(null);
    obj['1'] = 2;
    obj['&1'] = '&2';

    equal('{{ obj | urlencode | safe }}', {
      obj
    }, '1=2&%261=%262');
    finish(done);
  });

  it('urlize', (t, done) => {
    // from jinja test suite:
    // https://github.com/mitsuhiko/jinja2/blob/8db47916de0e888dd8664b2511e220ab5ecf5c15/jinja2/testsuite/filters.py#L236-L239
    equal('{{ "foo http://www.example.com/ bar" | urlize | safe }}',
      'foo <a href="http://www.example.com/">' +
      'http://www.example.com/</a> bar');

    // additional tests
    equal('{{ "" | urlize }}', '');
    equal('{{ "foo" | urlize }}', 'foo');

    // http
    equal('{{ "http://jinja.pocoo.org/docs/templates/" | urlize | safe }}',
      '<a href="http://jinja.pocoo.org/docs/templates/">http://jinja.pocoo.org/docs/templates/</a>');

    // https
    equal('{{ "https://jinja.pocoo.org/docs/templates/" | urlize | safe }}',
      '<a href="https://jinja.pocoo.org/docs/templates/">https://jinja.pocoo.org/docs/templates/</a>');

    // www without protocol
    equal('{{ "www.pocoo.org/docs/templates/" | urlize | safe }}',
      '<a href="http://www.pocoo.org/docs/templates/">www.pocoo.org/docs/templates/</a>');

    // .org, .net, .com without protocol or www
    equal('{{ "pocoo.org/docs/templates/" | urlize | safe }}',
      '<a href="http://pocoo.org/docs/templates/">pocoo.org/docs/templates/</a>');
    equal('{{ "pocoo.net/docs/templates/" | urlize | safe }}',
      '<a href="http://pocoo.net/docs/templates/">pocoo.net/docs/templates/</a>');
    equal('{{ "pocoo.com/docs/templates/" | urlize | safe }}',
      '<a href="http://pocoo.com/docs/templates/">pocoo.com/docs/templates/</a>');
    equal('{{ "pocoo.com:80" | urlize | safe }}',
      '<a href="http://pocoo.com:80">pocoo.com:80</a>');
    equal('{{ "pocoo.com" | urlize | safe }}',
      '<a href="http://pocoo.com">pocoo.com</a>');
    equal('{{ "pocoo.commune" | urlize | safe }}',
      'pocoo.commune');

    // truncate the printed URL
    equal('{{ "http://jinja.pocoo.org/docs/templates/" | urlize(12, true) | safe }}',
      '<a href="http://jinja.pocoo.org/docs/templates/" rel="nofollow">http://jinja</a>');

    // punctuation on the beginning of line.
    equal('{{ "(http://jinja.pocoo.org/docs/templates/" | urlize | safe }}',
      '<a href="http://jinja.pocoo.org/docs/templates/">http://jinja.pocoo.org/docs/templates/</a>');
    equal('{{ "<http://jinja.pocoo.org/docs/templates/" | urlize | safe }}',
      '<a href="http://jinja.pocoo.org/docs/templates/">http://jinja.pocoo.org/docs/templates/</a>');
    equal('{{ "&lt;http://jinja.pocoo.org/docs/templates/" | urlize | safe }}',
      '<a href="http://jinja.pocoo.org/docs/templates/">http://jinja.pocoo.org/docs/templates/</a>');

    // punctuation on the end of line
    equal('{{ "http://jinja.pocoo.org/docs/templates/," | urlize | safe }}',
      '<a href="http://jinja.pocoo.org/docs/templates/">http://jinja.pocoo.org/docs/templates/</a>');
    equal('{{ "http://jinja.pocoo.org/docs/templates/." | urlize | safe }}',
      '<a href="http://jinja.pocoo.org/docs/templates/">http://jinja.pocoo.org/docs/templates/</a>');
    equal('{{ "http://jinja.pocoo.org/docs/templates/)" | urlize | safe }}',
      '<a href="http://jinja.pocoo.org/docs/templates/">http://jinja.pocoo.org/docs/templates/</a>');
    equal('{{ "http://jinja.pocoo.org/docs/templates/\n" | urlize | safe }}',
      '<a href="http://jinja.pocoo.org/docs/templates/">http://jinja.pocoo.org/docs/templates/</a>\n');
    equal('{{ "http://jinja.pocoo.org/docs/templates/&gt;" | urlize | safe }}',
      '<a href="http://jinja.pocoo.org/docs/templates/">http://jinja.pocoo.org/docs/templates/</a>');

    // http url with username
    equal('{{ "http://testuser@testuser.com" | urlize | safe }}',
      '<a href="http://testuser@testuser.com">http://testuser@testuser.com</a>');

    // email addresses
    equal('{{ "testuser@testuser.com" | urlize | safe }}',
      '<a href="mailto:testuser@testuser.com">testuser@testuser.com</a>');

    // periods in the text
    equal('{{ "foo." | urlize }}', 'foo.');
    equal('{{ "foo.foo" | urlize }}', 'foo.foo');

    // markup in the text
    equal('{{ "<b>what up</b>" | urlize | safe }}', '<b>what up</b>');

    // breaklines and tabs in the text
    equal('{{ "what\nup" | urlize | safe }}', 'what\nup');
    equal('{{ "what\tup" | urlize | safe }}', 'what\tup');

    finish(done);
  });

  it('wordcount', (t, done) => {
    equal('{{ "foo bar baz" | wordcount }}', '3');
    equal(
      '{{ str | wordcount }}',
      { str: r.markSafe('foo bar baz') },
      '3');
    equal('{{ null | wordcount }}', '');
    equal('{{ undefined | wordcount }}', '');
    equal('{{ nothing | wordcount }}', '');
    finish(done);
  });

  it('xmlattr', (t, done) => {
    equal(
      '{{ { class: "input", id: "name" } | xmlattr }}',
      ' class="input" id="name"'
    );

    equal(
      '{{ { number: 5, missing: undefined, "null": null } | xmlattr }}',
      ' number="5"'
    );

    equal(
      '{{ { boolean: true, boolean2: false } | xmlattr }}',
      ' boolean="true" boolean2="false"'
    );

    equal(
      '{{ { escaped: "< > & \\" \' \\\\" } | xmlattr }}',
      ' escaped="&lt; &gt; &#38; &#34; &#39; &#92;"'
    );

    equal(
      '{{ { "<&\\"\'\\\\": "escaped" } | xmlattr }}',
      ' &lt;&#38;&#34;&#39;&#92;="escaped"'
    );

    equal(
      '{{ { class: "input" } | xmlattr(true) }}',
      ' class="input"'
    );

    equal(
      '{{ { class: "input" } | xmlattr(false) }}',
      'class="input"'
    );

    assert.throws(() => {
      render('{{ { "bad key": "value" } | xmlattr }}');
    }, {
      name: 'Template render error',
      message: /Template render error: Invalid attribute name: "bad key", cannot contain \[ \/>=\]/
    });

    assert.throws(() => {
      render('{{ { "bad=key": "value" } | xmlattr }}');
    }, {
      name: 'Template render error',
      message: /Template render error: Invalid attribute name: "bad=key", cannot contain \[ \/>=\]/
    });

    assert.throws(() => {
      render('{{ { "bad/key": "value" } | xmlattr }}');
    }, {
      name: 'Template render error',
      message: /Template render error: Invalid attribute name: "bad\/key", cannot contain \[ \/>=\]/
    });

    assert.throws(() => {
      render('{{ { "bad>key": "value" } | xmlattr }}');
    }, {
      name: 'Template render error',
      message: /Template render error: Invalid attribute name: "bad>key", cannot contain \[ \/>=\]/
    });

    finish(done);
  });
});
