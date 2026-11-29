import { DeduplicateGenerator, MergeGenerator, ObjectArray } from "../modules/BETL/index.js";
import { Exporter } from "../modules/Exporter/index.js";
import { ReadFile } from "../modules/file-reader/index.js";
import { CSV2JSON, XLSX2JSON } from "../modules/toJSON-convertor/index.js";

export async function main() {
    // -- TESTING CODE --
    // const basePath = "./resources/test data/AnF production recap info.xlsx";
    // const dailyPath = "./resources/test data/AnF daily status.csv";
    // getTables(basePath, dailyPath)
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
    <h2>A&F Job running statuses</h2>
    <label>
        Provide LAST 'A&F Production recap info' excel file as xlsx: 
        <input id="fi1" type="file" />
    </label>
    <label>
        Provide '616411_TBDP_AnF_report_mail' from stonebranch as CSV: 
        <input id="fi2" type="file" />
    </label>
    <button id="processBtn" disabled>Process Files</button>
    <div id="dwnld"></div>
    <hr/>
    <div id="optbls"></div>
    `;
    const fi1 = document.getElementById("fi1"), fi2 = document.getElementById("fi2"), processBtn = document.getElementById("processBtn");
    fi1.addEventListener("change", handleChange);
    fi2.addEventListener("change", handleChange);

    function handleChange() {
        const ext1 = fi1.files[0]?.name.split(".").pop().toLowerCase();
        const ext2 = fi2.files[0]?.name.split(".").pop().toLowerCase();
        processBtn.disabled = !(ext1 === "xlsx" && ext2 === "csv");
    }
    processBtn.addEventListener("click", () => getTables(fi1, fi2));
}

async function getTables(baseFile, dailyFile) {
    const dwnld = document.getElementById("dwnld"), optbls = document.getElementById("optbls");
    dwnld.innerHTML = "";
    optbls.innerHTML = "";
    try {
        const dailyData = await getDaily(dailyFile);
        const [anf, jrs] = await getAnFBase(baseFile);
        const anfres = update(anf, dailyData);
        const jrsres = update(jrs, dailyData);

        optbls.innerHTML = `
        <details>
            <summary>Show both Tables</summary>
            <div>
                <h3>A&F table</h3>
                ${Exporter.toHTML(anfres).result}
                <h3>job running status</h3>
                ${Exporter.toHTML(jrsres).result}
            </div>
        </details>`;

        const downloadBtn = document.createElement("button");
        downloadBtn.textContent = "Download tables in 2 XLS files";
        downloadBtn.addEventListener("click", () => {
            Exporter.toXLS(anfres).download("AnF.xls");
            Exporter.toXLS(jrsres).download("job running status.xls");
        });
        dwnld.replaceChildren(downloadBtn);
    } catch (e) {
        optbls.innerHTML = e.stack.replace(/\n/g, "<br>");
        console.error(e);
    }
}

async function getAnFBase(fileInput) {
    // // -- TESTING CODE --
    // const data = await ReadFile.from(ReadFile.Strategy.FilePath, fileInput).getArrayBuffer();
    // // -- TESTING CODE --
    const data = await ReadFile.from(ReadFile.Strategy.HTMLInputElement, fileInput).getArrayBuffer();
    const anf = await (await XLSX2JSON.from(data)).setSheetName("A&F").setRowStart(21).load();
    const jrs = await (await XLSX2JSON.from(data)).setSheetName("job running status").setRowStart(11).load();
    return [ObjectArray.createInstance(anf), ObjectArray.createInstance(jrs)];
}

async function getDaily(fileInput) {
    // // -- TESTING CODE --
    // let data = await ReadFile.from(ReadFile.Strategy.FilePath, fileInput).getString();
    // // -- TESTING CODE --
    let data = await ReadFile.from(ReadFile.Strategy.HTMLInputElement, fileInput).getString();
    data = CSV2JSON.from(data).setTextQualifier('"').load()['data'];
    return ObjectArray.createInstance(data);
}

function formatDate(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime()))
        return null;

    const MM = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const yyyy = date.getFullYear();

    const hours = date.getHours();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hh = String(hours % 12 || 12).padStart(2, '0');

    const mm = String(date.getMinutes()).padStart(2, '0');

    return `${MM}/${dd}/${yyyy} ${hh}:${mm} ${ampm}`;
}

function restoreExcelTime(date, onlyTime = false) {
    if (date === null) return date;

    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return date;

    const restored = new Date(d.getTime() + d.getTimezoneOffset() * 60000);
    const formatted = formatDate(restored);
    return onlyTime ? formatted.slice(-8) : formatted;
}

/**
 * @param {ObjectArray} base 
 * @param {ObjectArray} daily 
 */
function update(base, daily) {
    let df = daily
        .filter(item => item.status !== 'Running')
        .updateColumn("start time", item => item["start time"] !== "" ? new Date(item["start time"]) : null)
        .deduplicate(DeduplicateGenerator.setDeduplicatingColumns("instance name").max("start time"))
        .updateColumn("start time", item => formatDate(item["start time"]))
        .updateColumn("end time", item => formatDate(new Date(item["end time"])))
        .updateColumn("status", item => (item.status === "Finished" || item.status === "Success") ? "Completed" : item.status)
        ;

    df = base
        .updateColumn("Cutoff Time", item => restoreExcelTime(item["Cutoff Time"], true))
        .updateColumn("Start Time (CST)", item => restoreExcelTime(item["Start Time (CST)"]))
        .updateColumn("End Time (CST)", item => restoreExcelTime(item["End Time (CST)"]))
        .merge(
            MergeGenerator.source(df, (l, r) => l["Job name"].toLowerCase().trim() === r["instance name"].toLowerCase().trim())
                .presentInBoth()
                .update("Batch Status", "status")
                .update("Start Time (CST)", "start time")
                .update("End Time (CST)", "end time")
        )
        ;
    return df.execute().data;
}