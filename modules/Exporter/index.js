/**
 * Downloads data as a file in the browser.
 * @param {String} data The content to download
 * @param {String} fileName Name of the file to save (including extension)
 * @param {String} [mimeType="text/plain"] MIME type of the file. defaults to "text/plain"
 * @throws {Error} If data is empty or fileName is not provided
 *
 * @example
 * download("Hello World", "greeting.txt", "text/plain");
 * download(csvData, "report.csv", "text/csv");
 */
function download(data,fileName,mimeType="text/plain"){if(!data)throw new Error("data cannot be empty");if(!fileName)throw new Error("file name is required");const blob=new Blob([data],{type:mimeType}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url,a.download=fileName,a.click(),URL.revokeObjectURL(url)}const constructorKey=Symbol("Exporter");
/**
 * Exporter class for converting JSON data to various file formats.
 * Cannot be instantiated directly - use static methods instead.
 *
 * Supported data types for object values:
 * - string
 * - number
 * - boolean
 * - bigint
 * - Date
 * - null
 * - undefined
 *
 * Note: Validation checks the first row only. Ensure all rows have consistent structure
 * and data types to avoid runtime errors during export.
 *
 *
 * @class
 * @example
 * const data = [
 *   { name: "Alice", age: 30 },
 *   { name: "Bob", age: 25 }
 * ];
 *
 * // Export as CSV
 * Exporter.toCSV(data).download("users.csv");
 *
 * // Export with custom columns
 * Exporter.toJSON(data, ["name"]).show();
 *
 * // Chain methods
 * Exporter.toHTML(data).show().download("table.html");
 *
 * // Get the export string using result getter
 * Exporter.toHTML(data).result;
 */class Exporter{#data;#columns;#result;#mimeType;constructor(passedKey){if(passedKey!==constructorKey)throw new Error("Cannot create instance of Exporter using 'new', Call its static methods toCSV, toJSON, toHTML, toXLS, or toXML instead.")}
/**
     * Gets the exported result as a string.
     * @return {string}
     * @readonly
     */get result(){return this.#result}static#validateAndSetInput(jsonData,columns){if(void 0!==jsonData&&!Array.isArray(jsonData))throw new Error("data must be an array");if(!(jsonData&&0!==jsonData.length||columns))throw new Error("empty data & no columns provided. cannot export.");if(jsonData&&jsonData.length>0&&(null===jsonData[0]||"object"!=typeof jsonData[0]||Array.isArray(jsonData[0])))throw new Error("data must be an array of plain objects");if(jsonData&&jsonData.length>0&&!columns&&(columns=Object.keys(jsonData[0])),columns||(columns=[]),columns.length>0&&new Set(columns).size!==columns.length)throw new Error("duplicate column names found");if(jsonData&&jsonData.length>0&&columns.length>0){const dataCols=Object.keys(jsonData[0]);if(!columns.every(col=>dataCols.includes(col)))throw new Error(`provided columns do not match the data columns present\ndata keys: ${dataCols.join(", ")}\ncolumns: ${columns.join(", ")}`)}jsonData&&jsonData.length>0&&columns.length>0&&columns.forEach(col=>{const val=jsonData[0][col],type=typeof val;if(!(val instanceof Date||null===val||"string"===type||"number"===type||"boolean"===type||"undefined"===type||"bigint"===type))throw new Error("Object values must be one of: Date, null, string, number, boolean, undefined, bigint.")});const obj=new Exporter(constructorKey);return obj.#data=jsonData||[],obj.#columns=columns,obj.#result="",obj.#mimeType="text/plain",obj}
/**
     * Logs the exported result to the console.
     * @returns {Exporter} Returns this for method chaining
     *
     * @example
     * Exporter.toCSV(data).show();
     */show(){return console.log(this.#result),this}
/**
     * Downloads the exported result as a file.
     * @param {string} fileName - Name of the file to download (including extension)
     * @param {string} [mimeType] - MIME type override (defaults to format-specific type)
     * @returns {Exporter} Returns this for method chaining
     *
     * @example
     * Exporter.toCSV(data).download("report.csv");
     * Exporter.toHTML(data).download("table.html", "text/html");
     */download(fileName,mimeType){return mimeType||(mimeType=this.#mimeType),download(this.#result,fileName,mimeType),this}
/**
     * Exports data as JSON with optional column filtering and ordering.
     * @param {Object[]} jsonData - Array of plain objects to export
     * @param {string[]} [columns] - Column names to include (auto-detected from first row if omitted)
     * @returns {Exporter} Exporter instance with JSON result
     * @throws {Error} If data is invalid or contains unsupported types
     *
     * @example
     * Exporter.toJSON(data).download("data.json");
     * Exporter.toJSON(data, ["name", "age"]).show();
     */static toJSON(jsonData,columns){const obj=Exporter.#validateAndSetInput(jsonData,columns),filtered=obj.#data.map(row=>{const newRow={};return obj.#columns.forEach(col=>newRow[col]=row[col]),newRow});return obj.#result=JSON.stringify(filtered,null,2),obj.#mimeType="application/json",obj}
/**
     * Exports data as HTML table with Excel MIME type for opening in spreadsheet applications.
     * Note: This generates an HTML table, not a native .xls/.xlsx file. Modern Excel may show
     * security warnings. For proper Excel files, use a dedicated library. Users can copy/paste
     * into Excel and save as .xlsx for full compatibility.
     * @param {Object[]} jsonData - Array of plain objects to export
     * @param {string[]} [columns] - Column names to include (auto-detected from first row if omitted)
     * @returns {Exporter} Exporter instance with HTML table result and Excel MIME type
     * @throws {Error} If data is invalid or contains unsupported types
     *
     * @example
     * Exporter.toXLS(data).download("report.xls");
     */static toXLS(jsonData,columns){const obj=Exporter.toHTML(jsonData,columns);return obj.#mimeType="application/vnd.ms-excel",obj}
/**
     * This is a special case XLS function to convert single HTML string to XLS.
     * Use the toHTML() to create the actual table,
     * add anything required like headers to the html output in YOU MAIN CODE
     * then pass a single hmtl string to this function to create a consolidated XLS.
     * Chain with download(), show() or result to get required result
     * for consolidated HTML instead of just for 1 table which toXLS() gives
     * @param {String} htmlStr
     */static toXSLfromHTML(htmlStr){const obj=new Exporter(constructorKey);return obj.#result=htmlStr,obj.#mimeType="application/vnd.ms-excel",obj}
/**
     * Exports data as an HTML table with optional HTML escaping.
     * @param {Object[]} jsonData - Array of plain objects to export
     * @param {string[]} [columns] - Column names to include (auto-detected from first row if omitted)
     * @param {boolean} [doEscapeHTML=true] - Whether to escape HTML entities in values
     * @returns {Exporter} Exporter instance with HTML result
     * @throws {Error} If data is invalid or contains unsupported types
     *
     * @example
     * Exporter.toHTML(data).download("table.html");
     * Exporter.toHTML(data, null, false).show(); // No HTML escaping
     */static toHTML(jsonData,columns,doEscapeHTML=!0){const escapeHTML=val=>null==val?"":doEscapeHTML?String(val).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"):val,obj=Exporter.#validateAndSetInput(jsonData,columns),colLen=obj.#columns.length,htmlArr=["<table border='1'>"];let rowArr=[];for(let i=0;i<colLen;i++)rowArr.push(`<th>${escapeHTML(obj.#columns[i])}</th>`);htmlArr.push(`<tr>${rowArr.join("")}</tr>`);for(let i=0;i<obj.#data.length;i++){rowArr=[];for(let j=0;j<colLen;j++)rowArr.push(`<td>${escapeHTML(obj.#data[i][obj.#columns[j]])}</td>`);htmlArr.push(`<tr>${rowArr.join("")}</tr>`)}return htmlArr.push("</table>"),obj.#result=htmlArr.join(""),obj.#mimeType="text/html",obj}
/**
     * Exports data as CSV with proper escaping of special characters.
     * Handles quotes, commas, and newlines within values.
     * @param {Object[]} jsonData - Array of plain objects to export
     * @param {string[]} [columns] - Column names to include (auto-detected from first row if omitted)
     * @returns {Exporter} Exporter instance with CSV result
     * @throws {Error} If data is invalid or contains unsupported types
     *
     * @example
     * Exporter.toCSV(data).download("report.csv");
     * Exporter.toCSV(data, ["id", "name", "email"]).show();
     */static toCSV(jsonData,columns){const escapeValue=val=>{if(null==val)return'""';const str=String(val);return str.includes('"')||str.includes(",")||str.includes("\n")?`"${str.replace(/"/g,'""')}"`:`"${str}"`},obj=Exporter.#validateAndSetInput(jsonData,columns),colLen=obj.#columns.length,csvArr=[];let rowArr=[];for(let i=0;i<colLen;i++)rowArr.push(escapeValue(obj.#columns[i]));csvArr.push(rowArr.join(","));for(let i=0;i<obj.#data.length;i++){rowArr=[];for(let j=0;j<colLen;j++)rowArr.push(escapeValue(obj.#data[i][obj.#columns[j]]));csvArr.push(rowArr.join(","))}return obj.#result=csvArr.join("\n"),obj.#mimeType="text/csv",obj}
/**
     * Exports data as XML with sanitized tag names.
     * Column names are converted to valid XML tags (spaces to underscores, invalid chars removed).
     * @param {Object[]} jsonData - Array of plain objects to export
     * @param {string[]} [columns] - Column names to include (auto-detected from first row if omitted)
     * @returns {Exporter} Exporter instance with XML result
     * @throws {Error} If data is invalid, contains unsupported types, or column names produce invalid XML tags
     *
     * @example
     * Exporter.toXML(data).download("data.xml");
     * Exporter.toXML(data, ["id", "name"]).show();
     */static toXML(jsonData,columns){const escapeXML=val=>null==val?"":String(val).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"),sanitizeTag=name=>name.replace(/\s+/g,"_").replace(/[^a-zA-Z0-9_-]/g,"").replace(/^[0-9]/,"_$&"),obj=Exporter.#validateAndSetInput(jsonData,columns),colLen=obj.#columns.length,xmlArr=['<?xml version="1.0" encoding="UTF-8"?><records>'];for(let i=0;i<obj.#data.length;i++){const rowStr=[];for(let j=0;j<colLen;j++){const sanitizedTag=sanitizeTag(obj.#columns[j]);if(!sanitizedTag)throw new Error(`column "${obj.#columns[j]}" produces invalid XML tag name`);rowStr.push(`<${sanitizedTag}>${escapeXML(obj.#data[i][obj.#columns[j]])}</${sanitizedTag}>`)}xmlArr.push(`<row>${rowStr.join("")}</row>`)}return xmlArr.push("</records>"),obj.#result=xmlArr.join(""),obj.#mimeType="text/xml",obj}}export{Exporter,download};