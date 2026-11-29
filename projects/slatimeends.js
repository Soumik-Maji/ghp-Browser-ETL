import { DeduplicateGenerator, ObjectArray, PivotGenerator, SortGenerator, WindowGenerator } from "../modules/BETL/index.js";
import { Exporter } from "../modules/Exporter/index.js";
import { ReadFile } from "../modules/file-reader/index.js";
import { CSV2JSON, XLSX2JSON } from "../modules/toJSON-convertor/index.js";

export async function main() {
    const initialHTMLcontent = `
        <h1>SLA KPI Time ends</h1>
        <label style="cursor:pointer">
            Provide time end report file as CSV: 
            <input id="fi" type="file" style="cursor:pointer" />
        </label>
    `;
    document.body.innerHTML = initialHTMLcontent;
    const fileInput = document.getElementById("fi");

    fileInput.addEventListener("change", async () => {
        try {
            const timeendData = await getData(fileInput);
            const baseData = await getBase("./resources/sla time end base data.xlsx");
            update(timeendData, baseData);
        } catch (e) {
            document.body.innerHTML = "<h1>SLA KPI Time ends</h1>" + e.stack.replace(/\n/g, "<br>");
            console.error(e);
        }
    });

    // -- TESTING PURPOSE CODE --
    // const timeendData = await getData("./resources/temp/monthly timeends.csv");
    // const baseData = await getBase("./resources/sla time end base data.xlsx");
    // update(timeendData, baseData);
    // -- TESTING PURPOSE CODE --
}

async function getBase(filePath) {
    const rawData = await ReadFile.from(ReadFile.Strategy.FilePath, filePath).getArrayBuffer();
    return await (await XLSX2JSON.from(rawData)).load();
}

async function getData(fileInput) {
    // -- TESTING PURPOSE CODE --
    // const rawData = await ReadFile.from(ReadFile.Strategy.FilePath, fileInput).getString();
    // -- TESTING PURPOSE CODE --

    const rawData = await ReadFile.from(ReadFile.Strategy.HTMLInputElement, fileInput).getString();
    return CSV2JSON.from(rawData).setTextQualifier('"').load().data;
}

function update(data, base) {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const timeends = ObjectArray.createInstance(data)
        .drop("instance name")
        .rename("trigger time", "trigger")
        .rename("end time", "end")
        .addColumn("t_time", item =>{
            const d = new Date(item.trigger);
            return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")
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
        .filter(item=>item.row_number === 1)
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

    const htmlContent = Exporter.toHTML(result, newCols).result;
    document.body.innerHTML += htmlContent;

    const downloadBtn = document.createElement("button");
    downloadBtn.textContent = "Download table in XLS format"
    downloadBtn.addEventListener("click", () => Exporter.toXLS(result, newCols).download("SLAKPI time ends.xls"));
    document.body.appendChild(downloadBtn);
}
