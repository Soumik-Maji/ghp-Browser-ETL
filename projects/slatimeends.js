import { ObjectArray, PivotGenerator, SortGenerator, WindowGenerator } from "../modules/BETL/index.js";
import { Exporter } from "../modules/Exporter/index.js";
import { ReadFile } from "../modules/file-reader/index.js";
import { CSV2JSON, XLSX2JSON } from "../modules/toJSON-convertor/index.js";

export async function main() {
  // -- TESTING CODE --
  // const timeendData = await getData("./resources/temp/monthly timeends.csv");
  // const baseData = await getBase("./resources/sla time end base data.xlsx");
  // update(timeendData, baseData);
  // -- TESTING CODE --

  document.body.innerHTML = `
    <style>
      html, body { height: 100%; margin: 0; }
      body { display: flex; flex-direction: column; }
      hr { width: 100%; box-sizing: border-box; }
      button, label { align-self: flex-start; }
      #optbls { flex: 1; min-height: 0; overflow: auto; }
      label, input, details, button { cursor: pointer; }
      details > div { cursor: default; }
    </style>
    <h2>SLA KPI Time ends</h2>
    <label>
      Provide SLAKPI Time ends base data as XLSX:
      <input id="fi1" type="file" />
    </label>
    <label>
      Provide time end report file as CSV:
      <input id="fi2" type="file" />
    </label>
    <button id="processBtn" disabled>Process Files</button>
    <div id="dwnld"></div>
    <hr/>
    <div id="optbls"></div>
  `;
  const base = document.getElementById("fi1"), data = document.getElementById("fi2"),
    processBtn = document.getElementById("processBtn");

  base.addEventListener("change", handleChange);
  data.addEventListener("change", handleChange);

  function handleChange() {
    const ext1 = base.files[0]?.name.split(".").pop().toLowerCase();
    const ext2 = data.files[0]?.name.split(".").pop().toLowerCase();
    processBtn.disabled = !(ext1 === "xlsx" && ext2 === "csv");
  }
  processBtn.addEventListener("click", () => getTables(base, data));
}

async function getTables(baseFile, dataFile) {
  const dwnld = document.getElementById("dwnld"), optbls = document.getElementById("optbls");
  dwnld.innerHTML = ""; optbls.innerHTML = "";
  try {
    const timeendData = await getData(dataFile);
    const baseData = await getBase(baseFile);
    const [result, newCols] = update(timeendData, baseData);
    optbls.innerHTML = Exporter.toHTML(result, newCols).result;

    const downloadBtn = document.createElement("button");
    downloadBtn.textContent = "Download table in XLS format"
    downloadBtn.addEventListener("click", () => Exporter.toXLS(result, newCols).download("SLAKPI time ends.xls"));
    dwnld.replaceChildren(downloadBtn);

  } catch (e) {
    optbls.innerHTML = e.message + "<br>" + e.stack.replace(/\n/g, "<br>");
    console.error(e);
  }
}

async function getBase(filePath) {
  // -- TESTING CODE --
  // const rawData = await ReadFile.from(ReadFile.Strategy.FilePath, filePath).getArrayBuffer();
  // -- TESTING CODE --
  const rawData = await ReadFile.from(ReadFile.Strategy.HTMLInputElement, filePath).getArrayBuffer();
  return await (await XLSX2JSON.from(rawData)).load();
}

async function getData(fileInput) {
  // -- TESTING CODE --
  // const rawData = await ReadFile.from(ReadFile.Strategy.FilePath, fileInput).getString();
  // -- TESTING CODE --
  const rawData = await ReadFile.from(ReadFile.Strategy.HTMLInputElement, fileInput).getString();
  return CSV2JSON.from(rawData).setTextQualifier('"').load().data;
}

function update(data, base) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const timeends = ObjectArray.createInstance(data)
    .drop("instance name")
    .rename("trigger time", "trigger")
    .rename("end time", "end")
    .addColumn("t_time", item => {
      const d = new Date(item.trigger);
      return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0")
    })
    .updateColumn("trigger", item => {
      const d = new Date(item.trigger);
      return `${String(d.getDate()).padStart(2, "0")}-${months[d.getMonth()]}`;
    })
    .updateColumn("end", item => item.end === "" ? null : new Date(item.end))
    .window(
      WindowGenerator.partitionBy("workflow", "trigger")
        .orderBy(SortGenerator.asc("t_time").desc("end"))
        .rowNumber()
    )
    .filter(item => item.row_number === 1)
    .drop("t_time", "row_number")
    .updateColumn("end", item => {
      if (item.end === null)
        return null;

      const d = item.end;
      const date = `${String(d.getDate()).padStart(2, "0")}-${months[d.getMonth()]}`;

      let hour = d.getHours(), ampm = "AM";
      const min = d.getMinutes();
      if (hour >= 12)
        ampm = "PM";
      if (hour > 12)
        hour -= 12;
      else if (hour === 0)
        hour = 12;
      const time = `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}${ampm}`;

      return date === item.trigger ? time : `${date} ${time}`;
    })
    .pivot(PivotGenerator.pivotOn("trigger").values("end"))
    .renameRegex("*_end", "$0")
    // .log()
    ;

  const joinedBaseData = ObjectArray.createInstance(base)
    .leftJoin(timeends, (l, r) => l['Critical Batch Jobs'].toLowerCase() === r.workflow.toLowerCase())
    .sort(SortGenerator.asc("S.No", item => Number(item)))
    .drop("workflow")
    .execute()
    ;

  const descCols = joinedBaseData.columns.slice(0, 7);
  const dateCols = joinedBaseData.columns.slice(7);
  const newCols = [...descCols, ...dateCols.sort()];
  const result = joinedBaseData.data;

  return [result, newCols];
}
