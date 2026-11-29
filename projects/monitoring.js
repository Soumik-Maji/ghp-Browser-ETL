import { DeduplicateGenerator, GroupByGenerator, ObjectArray, SortGenerator, WindowGenerator } from "../modules/BETL/index.js";
import { ReadFile } from "../modules/file-reader/index.js";
import { CSV2JSON, XLSX2JSON } from "../modules/toJSON-convertor/index.js";
import { Exporter } from "../modules/Exporter/index.js";

export async function main() {
    const initialHTMLcontent = `
        <h1>Monitoring</h1>
        <label style="cursor:pointer">
            Provide report file as CSV: 
            <input id="fi" type="file" style="cursor:pointer" />
        </label>
    `;
    document.body.innerHTML = initialHTMLcontent;
    const fileInput = document.getElementById("fi");

    fileInput.addEventListener("change", async () => {
        try {
            const monitoringData = await getMonitoringData("./resources/monitoring sheet.xlsx");
            const runs = await getRuns(fileInput);
            update(monitoringData, runs);
        }
        catch (e) {
            document.body.innerHTML = "<h1>Monitoring</h1>" + e.stack.replace(/\n/g, "<br>");
            console.error(e);
        }
    });

    // -- TESTING PURPOSE CODE --
    // const monitoringData = await getMonitoringData("./resources/monitoring sheet.xlsx");
    // const runs = await getRuns("./resources/temp/daily monitoring.csv");
    // update(monitoringData, runs);
    // -- TESTING PURPOSE CODE --
}

async function getMonitoringData(excelLoc) {
    const monitoringData = await ReadFile.from(ReadFile.Strategy.FilePath, excelLoc).getArrayBuffer();
    const monitoringJson = await (await XLSX2JSON.from(monitoringData)).load();
    return ObjectArray.createInstance(monitoringJson);
}

async function getRuns(fileInput) {
    // -- TESTING PURPOSE CODE --
    // const monitoringData = await ReadFile.from(ReadFile.Strategy.FilePath, fileInput).getString();
    // -- TESTING PURPOSE CODE --

    const monitoringData = await ReadFile.from(ReadFile.Strategy.HTMLInputElement, fileInput).getString();
    const monitoringJson = CSV2JSON.from(monitoringData).setTextQualifier('"').load()['data'];
    return ObjectArray.createInstance(monitoringJson);
}

function getTime(time) {
    if (time === null) return "";
    let hour = time.getHours(), minute = time.getMinutes(), ampm = "AM";
    if (hour > 12) {
        hour -= 12;
        ampm = "PM";
    }
    else if (hour === 0)
        hour = 12;
    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${ampm}`;
}

function update(monitoringData, runs) {
    const aggRuns = runs
        .rename("instance name", "name")
        .rename("start time", "start")
        .rename("end time", "end")
        .updateColumn("start", item => new Date(item.start))
        .addColumn("isSuccess", item => item.status === "Success" ? 1 : 0)
        .window(
            WindowGenerator
                .partitionBy("name")
                .orderBy(SortGenerator.desc("start"))
                .rowNumber()
                .sum("isSuccess")
                .count()
        )
        .filter(item => item.row_number <= 10)

        // .filter(item=> item.status !== "Success")
        
        .addColumn("statusGraph", item => {
            const st = item.status;
            if (st === "Success")
                return `<span style="display: block; width: 100%; height: 100%; background-color: #008000;">&nbsp;</span>`;
            else if (st === "Running")  // I don't think 'Waiting' is applicable for workflows
                return `<span style="display: block; width: 100%; height: 100%; background-color: #FFFF00;">&nbsp;</span>`;
            else
                return `<span style="display: block; width: 100%; height: 100%; background-color: #FF0000;">&nbsp;</span>`;
        })
        .updateColumn("status", item => {
            if (item.count_all === 1)
                return item.status;
            else if (item.count_all === item.sum_isSuccess)
                return "Success";
            return `${item.sum_isSuccess}/${item.count_all}`;
        })
        .groupBy(
            GroupByGenerator.setGroupingColumns("name")
                .max("start", "recent_start")
                .collectList("statusGraph", "last10status")
                .max("status", "status_aggregate")
        )
        // .log()
        ;

    const monitored = monitoringData
        .deduplicate(DeduplicateGenerator.setDeduplicatingColumns("Job Name"))
        .select("Job Name", "Frequency", "Start Time (CST)")
        .rename("Start Time (CST)", "sheet_start_time")
        .updateColumn("sheet_start_time", item => {
            const cstTime = item.sheet_start_time;
            if(cstTime instanceof Date) {
                const trueUtcDate = new Date(cstTime.getTime() + (6 * 60 * 60 * 1000));
                return getTime(new Date(trueUtcDate.toISOString()));
            }
            return cstTime;
        })
        .leftJoin(aggRuns, (l, r) => l["Job Name"].toLowerCase().trim() === r.name.toLowerCase().trim())  // had to do due to capitalization mismatches
        .drop("name")
        .updateColumn("last10status", item => {
            const cs = item.last10status;
            if (cs)
                return `<div style="display: inline-flex; width: 100%; height: 100%;">${cs.toReversed().join("")}</div>`;
            return "";
        })
        .updateColumn("recent_start", item => getTime(item.recent_start))
        .log()
        ;

    const computerData = monitored.execute().data,
        columns = ["last10status", "status_aggregate", "Job Name", "Frequency", "sheet_start_time", "recent_start"];
    const output = Exporter.toHTML(computerData, columns, false).result;
    document.body.innerHTML = output;
}
