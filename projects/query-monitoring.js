import { DeduplicateGenerator, ObjectArray } from "../modules/BETL/index.js";
import { ReadFile } from "../modules/file-reader/index.js";
import { XLSX2JSON } from "../modules/toJSON-convertor/index.js";
import { Exporter } from "../modules/Exporter/index.js";

export async function main() {
    document.body.innerHTML = "<h1>Query Monitoring</h1>";
    try {
        const fileData = await ReadFile.from(ReadFile.Strategy.FilePath, "./resources/monitoring sheet.xlsx").getArrayBuffer();
        const rawData = await (await XLSX2JSON.from(fileData)).load();
        const output = queryFunction(ObjectArray.createInstance(rawData)).execute().data;
        if (output.length === 0)
            document.body.innerHTML += "<h3>No data to display</h3>";
        else
            document.body.innerHTML += Exporter.toHTML(output).result;
    } catch (e) {
        document.body.innerHTML += e.stack.replace(/\n/g, "<br>");
        console.error(e);
    }
}

function queryFunction(data) {
    return data
        .drop("S.N0", "Status")
        // .filter(item => item["App Name"]?.toLowerCase() === "nsh")
        // .deduplicate(DeduplicateGenerator.setDeduplicatingColumns("Process"))
        .filter(item => item["Frequency"].indexOf("Daily") === -1)
        ;
}
