const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const HeaderHtmlParser = require("./header-html-parser");
const DocBuilderConverter = require("./converters/doc-builder-converter");

test("patient header preserves four rows and two columns with either Builder argument order", async () => {
  const header = await new HeaderHtmlParser().parse(
    "<table>" + "<tr><td>Name</td><td>Value</td></tr>".repeat(4) + "</table>"
  );
  const script = new DocBuilderConverter().generateDocBuilderScript(
    "sample.docx", [], true, header
  );
  for (const rowsFirst of [true, false]) {
    const cells = [];
    const Api = {
      CreateTable(a, b) {
        const [rows, cols] = rowsFirst ? [a, b] : [b, a];
        return {
          GetRowsCount: () => rows,
          SetWidth() {},
          SetTableCellMarginTop() {},
          SetTableCellMarginBottom() {},
          GetRow(row) {
            assert.ok(row < rows);
            return {
              GetCell(col) {
                assert.ok(col < cols);
                cells.push([row, col]);
                return { GetContent: () => ({ GetElement: () => null }) };
              },
            };
          },
        };
      },
      GetDocument: () => ({
        GetSections: () => [{
          GetHeader: () => ({ RemoveAllElements() {}, AddElement() {} }),
        }],
      }),
    };
    vm.runInNewContext(script, { Api, builder: { OpenFile() {}, CloseFile() {} } });
    assert.equal(cells.length, 8);
    assert.deepEqual(cells.at(-1), [3, 1]);
  }
});
