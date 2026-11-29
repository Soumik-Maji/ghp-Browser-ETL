/**
 * @internal
 * ParserValidator
 * ---------------
 * Internal utility class for performing lightweight validation.
 *
 * Provides:
 * - Type validation against a fixed set of supported JavaScript types.
 * - Custom condition-based validation with error reporting.
 *
 * Errors are reported using `throw new Error(...)`.
 * This class is intended for **internal use only** and its API may change.
 */
class ParserValidator{
/**
     * Allowed data types for validation.
     * Frozen to prevent modification at runtime.
     *
     * @readonly
     * @enum {string}
     */
static dataTypes=Object.freeze({string:"string",number:"number",boolean:"boolean",object:"object",function:"function"});
/**
     * Validates that a value matches the expected data type.
     *
     * @param {*} n - The value to validate.
     * @param {string} type - The expected type. Must be one of ParserValidator.dataTypes.
     * @example
     * ParserValidator.validateDataType(123, ParserValidator.dataTypes.number); // OK
     * ParserValidator.validateDataType("abc", ParserValidator.dataTypes.number); // Error
     */
static validateDataType(n,type){if(!Object.values(ParserValidator.dataTypes).includes(type))throw new Error(`${type} is not a valid data type.`);if(typeof n!==type)throw new Error(`Data type of ${n} is not ${type}.`)}
/**
     * Runs a custom validation check based on a condition.
     * If the condition evaluates to true, an error is reported.
     *
     * @param {boolean} condition - Condition that indicates a validation failure.
     * @param {string} errorMessage - Message to display when validation fails.
     * @example
     * ParserValidator.customValidator(value < 0, "Value must not be negative");
     */static customValidator(condition,errorMessage){if(condition)throw new Error(errorMessage)}}const constructorKey$3=Symbol("CSV2JSON");
/**
 * CSV2JSON
 * --------
 * Public API for parsing JSON from CSV like string.
 *
 * Supports reading from String data type only
 *
 * Features:
 * - Detects headers (default) or generates them if missing
 * - Handles duplicates & missing headers, text qualifiers
 * - Configurable separators (row, column) and skipped lines
 * - Collects malformed rows into a `rejects` list
 *
 * Example:
 * ```js
 * const parser = CSV2JSON.from(fileInput);
 * const { data, rejects } = parser
 *     .setColumnSeparator(";")
 *     .setTextQualifier('"')
 *     .load();
 * ```
 */class CSV2JSON{#data=null;#hasHeader;#rowSeparator;#columnSeparator;#textQualifier;#skipFirstNLines;
/**
     * @private
     * Creates a new CSV2JSON instance.
     * Do not call directly — use {@link CSV2JSON.from}.
     */
constructor(passedKey){if(passedKey!==constructorKey$3)throw new Error("Cannot call CSV2JSON with 'new'. Call static function from().");return this}
/**
     * @private
     * reset the configurations for reading csv files
     */
#resetConfig(){this.#hasHeader=!0,this.#rowSeparator="\n",this.#columnSeparator=",",this.#textQualifier="",this.#skipFirstNLines=0}
/**
     * Disable header detection.
     * Instead, auto-generate headers (`c0`, `c1`, …).
     * @returns {CSV2JSON} this (for chaining)
     */hasNoHeader(){return this.#hasHeader=!1,this}
/**
     * Define a custom row separator.
     *
     * NOTE: `\r\n` & `\r` are replaced with `\n` here & in {@link CSV2JSON.load()} for consistency across systems
     * @param {string} value - e.g., "\n", ";" or "|"
     * @returns {CSV2JSON} this (for chaining)
     */setRowSeparator(value){return"\r\n"!==value&&"\r"!==value||(value="\n"),ParserValidator.validateDataType(value,ParserValidator.dataTypes.string),this.#rowSeparator=value,this}
/**
     * Define a custom column separator.
     * @param {string} value - e.g., ",", ";", "\t"
     * @returns {CSV2JSON} this (for chaining)
     */setColumnSeparator(value){return ParserValidator.validateDataType(value,ParserValidator.dataTypes.string),this.#columnSeparator=value,this}
/**
     * Define a text qualifier (quote character) to allow separators inside quoted strings.
     * @param {string} value - e.g., `"`, `'`
     * @returns {CSV2JSON} this (for chaining)
     */setTextQualifier(value){return ParserValidator.validateDataType(value,ParserValidator.dataTypes.string),this.#textQualifier=value,this}
/**
     * Skip a fixed number of lines before parsing.
     * @note **skipping** is done after **ROW separation**
     * @param {number} value - number of lines to skip (must be >= 0)
     * @returns {CSV2JSON} this (for chaining)
     */setSkipFirstNLines(value){return ParserValidator.validateDataType(value,ParserValidator.dataTypes.number),ParserValidator.customValidator(value<0,"Can not skip negative lines"),this.#skipFirstNLines=value,this}
/**
     * Initializes instance & takes a string for conversion.
     * @param {string} csvString
     * @returns {CSV2JSON} A configured parser instance.
     * @throws Error if input is not a string.
     */
static from(csvString){ParserValidator.validateDataType(csvString,ParserValidator.dataTypes.string);const tmpObj=new CSV2JSON(constructorKey$3);return tmpObj.#resetConfig(),tmpObj.#data=csvString,tmpObj}
/**
     * @private
     * Extracts header row from the provided rows.
     *
     * Behavior:
     * - If `#hasHeader` is true:
     *   - Uses the first row as header
     *   - Converts all names to lowercase
     *   - Replaces empty headers with `"missing_header"`
     *   - Deduplicates headers by appending `_0`, `_1`, etc.
     * - If `#hasHeader` is false:
     *   - Creates default headers: `c0`, `c1`, …
     * @param {string[]} rows - Array of raw row strings (first row expected as header if present)
     * @returns {string[]} Normalized header array
     */#extractHeaderRow(rows){let headerRow=[];if(this.#hasHeader){headerRow=this.#smartSplit(rows[0]).map(item=>""===item?(console.warn("Column name is empty. Changed it to 'missing_header'"),"missing_header"):item.toLowerCase());const seen={};headerRow.forEach(item=>seen[item]=!1),headerRow.forEach((item,index)=>{let suffix=0;if(seen.hasOwnProperty(item)){if(!0===seen[item]){let newColName=`${item}_${suffix}`;for(;seen.hasOwnProperty(newColName);)suffix++,newColName=`${item}_${suffix}`;console.warn(`Column name '${item}' in column-${index+1} already exists changed it to ${newColName}`),headerRow[index]=newColName,seen[newColName]=!0}seen[item]=!0}})}else{const headerLength=this.#smartSplit(rows[0]).length;headerRow=Array.from({length:headerLength},(_,index)=>`c${index}`)}return headerRow}
/**
     * @private
     * Splits a CSV row into columns, respecting text qualifiers.
     *
     * Features:
     * - Supports quoted values containing column separators
     * - Supports escaped text qualifiers (`""` → `"` if qualifier is `"`)
     * - Trims whitespace around column values
     *
     * Example:
     * ```csv
     * "John, Doe",25,"New York"
     * ```
     * → `["John, Doe", "25", "New York"]`
     * @param {string} row - Single CSV row string
     * @returns {string[]} Array of column values
     */
#smartSplit(row){const result=[];let current="",insideQuotes=!1;for(let i=0;i<row.length;i++){const char=row[i];char===this.#textQualifier?insideQuotes&&row[i+1]===this.#textQualifier?(current+=this.#textQualifier,i++):insideQuotes=!insideQuotes:char!==this.#columnSeparator||insideQuotes?current+=char:(result.push(current.trim()),current="")}return result.push(current.trim()),result}
/**
     * Parses the loaded string data into JSON.
     *
     * Behavior:
     * - If headers are enabled, uses first row as keys.
     * - Empty headers become `"missing_header"`.
     * - Duplicate headers are renamed (`header`, `header_0`, …).
     * - If headers are disabled, columns are named `c0`, `c1`, …
     * - Malformed rows (wrong number of columns) are skipped and stored in `rejects`.
     *
     * After parsing, configuration resets to defaults incase another load is required.
     * @returns {{ data: Object[], rejects: string[] }}
     *   - `data`: Array of parsed row objects
     *   - `rejects`: Array of Strings containing skipped malformed rows
     */load(){let textData=this.#data.replace(/\r\n|\r/g,"\n");textData=textData.trim();let rows=textData.split(this.#rowSeparator);rows=rows.slice(this.#skipFirstNLines);const headerRow=this.#extractHeaderRow(rows),headerLength=headerRow.length;this.#hasHeader&&(rows=rows.slice(1));const result=[];let rejects=[];for(let i=0;i<rows.length;i++){const row=rows[i];if(0===row.length)continue;const rowElms=this.#smartSplit(row);if(rowElms.length!==headerLength){console.warn(`Row ${i} number of columns does not equal header number of columns`),rejects.push(row);continue}const objElm={};for(let index=0;index<headerRow.length;index++)objElm[headerRow[index]]=rowElms[index];result.push(objElm)}return this.#resetConfig(),{rejects:rejects,data:result}}}const constructorKey$2=Symbol("JSON2JSON");
/**
 * JSONReader
 * ----------
 * Public API for parsing JSON from string.
 *
 * Supports reading JSON from string
 *
 * Usage:
 * ```js
 * const reader = JSONReader.from(fileInput);
 * const data = reader.load(); // returns parsed JSON object
 * ```
 */class JSON2JSON{#data=null;
/**
     * @private
     * Creates a new JSON2JSON instance.
     * Do not call directly — use {@link JSON2JSON.from}.
     */
constructor(passedKey){if(passedKey!==constructorKey$2)throw new Error("Cannot call JSON2JSON with 'new'. Call static function from().");return this}
/**
     * Initializes instance & takes string for conversion
     * @param {string} jsonString
     * @returns {JSON2JSON} A configured parser instance.
     * @throws Error if input is not a string.
     */static from(jsonString){ParserValidator.validateDataType(jsonString,ParserValidator.dataTypes.string);const tmpObj=new JSON2JSON(constructorKey$2);return tmpObj.#data=jsonString,tmpObj}
/**
     * Parses the string to JSON.
     * @returns {any} Parsed JSON object
     * @throws Error if the JSON string is invalid
     */load(){try{return JSON.parse(this.#data)}catch(e){throw new Error("Invalid JSON format: "+e.message)}}}const constructorKey$1=Symbol("XLSX2JSON");
/**
 * XLSX2JSON
 * --------
 * Public API for parsing JSON from XLSX data.
 *
 * Supports reading from ArrayBuffers only
 *
 * Features:
 * - List all the sheets present in xlsx file
 * - Read data from mentioned sheet only
 * - Detects headers (default) or generates them if missing
 * - Relaxed header check to read data more freely (gives almost complete data)
 * - Handles duplicates & missing headers
 * - Configurable cell locations (starting row & column bounds)
 *
 * Example:
 * ```js
 * const parser = await XLSX2JSON.from(data);
 * const data1 = await parser
 *      .setSheetName("groceries")
 *      .relaxValidation()
 *      .load();
 * const data2 = await parser
 *      .setSheetName("groceries")
 *      .setColumnBounds("B", "G")
 *      .setRowStart(8)
 *      .relaxValidation()
 *      .load();
 * ```
 */class XLSX2JSON{#sheetMapping={"":"xl/worksheets/sheet1.xml"};#entries={};#sharedStrings=[];#textStyles=null;#standardFormatTypes=Object.freeze({14:"date",15:"date",16:"date",17:"date",18:"date",19:"date",20:"date",21:"date",22:"date",27:"date",30:"date",36:"date",45:"date",46:"date",47:"date",9:"percentage",10:"percentage",37:"currency",38:"currency",39:"currency",40:"currency"});#mergedCells;#sheetName;#startingColumn;#endingColumn;#startingRow;#hasHeader;#relaxValidation;static#columnNameToNumber(name){if(!/^[A-Z]+$/i.test(name))throw new Error(`Invalid column name: '${name}'`);name=name.toUpperCase();let result=0;for(let i=0;i<name.length;i++)result=26*result+(name.charCodeAt(i)-64);return result}static#columnNumberToName(num){let result="";for(;num>0;){const remainder=(num-1)%26;result=String.fromCharCode(remainder+65)+result,num=Math.floor((num-1)/26)}return result}#resetConfig(){this.#sheetName="",this.#startingColumn=XLSX2JSON.#columnNameToNumber("A"),this.#endingColumn=null,this.#startingRow=1,this.#hasHeader=!0,this.#relaxValidation=!1,this.#mergedCells={}}
/**
     * Provide sheet name need to read from.
     * Defaults to first sheet when not called or provided empty string.
     * @param {string} value sheet name
     * @returns {XLSX2JSON} this (for chaining)
     * @throws invalid sheet name throws error
     */setSheetName(value){return ParserValidator.customValidator(!this.#sheetMapping.hasOwnProperty(value),`No sheet named ${value} is in provided file.`),this.#sheetName=value,this}
/**
     * Provide the column bounds within which data needs to be read.
     * @param {string} startingColumn
     * @param {string} endingColumn defaults to null, mean read everything
     * @returns {XLSX2JSON} this (for chaining)
     */setColumnBounds(startingColumn,endingColumn=null){if(ParserValidator.validateDataType(startingColumn,ParserValidator.dataTypes.string),this.#startingColumn=XLSX2JSON.#columnNameToNumber(startingColumn),endingColumn&&(ParserValidator.validateDataType(endingColumn,ParserValidator.dataTypes.string),this.#endingColumn=XLSX2JSON.#columnNameToNumber(endingColumn)),this.#endingColumn&&this.#startingColumn>this.#endingColumn)throw new Error(`Starting column bound '${startingColumn}' cannot be greater than ending column bound '${endingColumn}'.`);return this}
/**
     * Provide starting row number from where reading data should start.
     * @param {number} rowStart
     * @returns {XLSX2JSON} this (for chaining)
     */setRowStart(rowStart){return ParserValidator.validateDataType(rowStart,ParserValidator.dataTypes.number),ParserValidator.customValidator(rowStart<1,"Starting row cannot be less than 1"),this.#startingRow=rowStart,this}
/**
     * Boolean setter to relax the header checking process.
     * Gives almost identical data as in excel except empty lines,
     * @returns {XLSX2JSON} this (for chaining)
     */relaxValidation(){return this.#relaxValidation=!0,this}
/**
     * Boolean setter to disable first row as header.
     * @returns {XLSX2JSON} this (for chaining)
     */hasNoHeader(){return this.#hasHeader=!1,this}
/**
     * all sheet names present in excel
     * @returns {string[]}
     */
getAllSheetNames(){return Object.keys(this.#sheetMapping)}constructor(passedKey){if(passedKey!==constructorKey$1)throw new Error("Cannot call XLSX2JSON with 'new'. Call static function from().");return this}#setEntries(buffer){const data=new Uint8Array(buffer),view=new DataView(buffer);let entries={};for(let offset=0;offset<=view.byteLength-4;){if(67324752!==view.getUint32(offset,!0)){offset++;continue}const nameLen=view.getUint16(offset+26,!0),extraLen=view.getUint16(offset+28,!0),compressedSize=view.getUint32(offset+18,!0),compression=view.getUint16(offset+8,!0);let name="";for(let i=0;i<nameLen;i++)name+=String.fromCharCode(data[offset+30+i]);const dataStart=offset+30+nameLen+extraLen,dataEnd=dataStart+compressedSize;entries[name]={compression:compression,data:buffer.slice(dataStart,dataEnd)},offset=dataEnd}this.#entries=entries}async#decompressRaw(entry){if(!entry)return null;if(0===entry.compression)return(new TextDecoder).decode(entry.data);const ds=new DecompressionStream("deflate-raw"),decompressedStream=new Response(entry.data).body.pipeThrough(ds);return await new Response(decompressedStream).text()}async#getXMLdoc(key){const xmlText=await this.#decompressRaw(this.#entries[key]);return(new DOMParser).parseFromString(xmlText,"application/xml")}async#setSharedStrings(){let sharedStrings=[];if(void 0===this.#entries["xl/sharedStrings.xml"])throw new Error("File is not proper xlsx. Cannot find xl/sharedStrings.xml");const siNodes=(await this.#getXMLdoc("xl/sharedStrings.xml")).getElementsByTagName("si");for(const si of siNodes){const tNodes=si.getElementsByTagName("t");sharedStrings.push([...tNodes].map(t=>t.textContent).join(""))}this.#sharedStrings=sharedStrings}async#setSheetNameMapping(){const relatedSheets="xl/_rels/workbook.xml.rels",nameMapping={};if(void 0===this.#entries["xl/workbook.xml"])throw new Error("File is not proper xlsx. Cannot find xl/workbook.xml");if(void 0===this.#entries[relatedSheets])throw new Error(`File is not proper xlsx. Cannot find ${relatedSheets}`);let doc=await this.#getXMLdoc("xl/workbook.xml"),nodes=doc.getElementsByTagName("sheet");for(const node of nodes){const name=node.getAttribute("name");nameMapping[node.getAttribute("r:id")]=[name]}const workbookPr=doc.querySelector("workbookPr");"1"===workbookPr?.getAttribute("date1904")&&console.warn("Excel file is using 1904 as starting date. Dates might be off by ~4 years. Better convert file to modern excel format."),doc=await this.#getXMLdoc(relatedSheets),nodes=doc.getElementsByTagName("Relationship");for(const node of nodes){const name=node.getAttribute("Target"),id=node.getAttribute("Id");nameMapping.hasOwnProperty(id)&&nameMapping[id].push(`xl/${name}`)}Object.values(nameMapping).forEach(item=>this.#sheetMapping[item[0]]=item[1])}async#setStyleDoc(){const xfs=(await this.#getXMLdoc("xl/styles.xml")).querySelectorAll("cellXfs > xf");this.#textStyles=xfs}
/**
     * Initializes instance & takes array buffer for conversion
     * @param {ArrayBuffer} xlsxArrayBuffer
     * @returns {Promise<XLSX2JSON>} for chaining
     */static async from(xlsxArrayBuffer){const tmpObj=new XLSX2JSON(constructorKey$1);tmpObj.#resetConfig();const buffer=xlsxArrayBuffer;return tmpObj.#setEntries(buffer),await tmpObj.#setSharedStrings(),await tmpObj.#setSheetNameMapping(),await tmpObj.#setStyleDoc(),tmpObj}#applyStyle(styleIndex,value){if(null===styleIndex||null===value||!this.#textStyles[styleIndex])return value;const xf=this.#textStyles[styleIndex],applyNumFrmt="0"!==xf.getAttribute("applyNumberFormat"),numFrmtId=parseInt(xf.getAttribute("numFmtId")??"0",10);if(xf.hasAttribute("applyNumberFormat")&&!applyNumFrmt)return value;const type=this.#standardFormatTypes[numFrmtId];return"date"===type?XLSX2JSON.#excelDateToJsDate(value):"percentage"===type?100*parseFloat(value)+"%":"currency"===type?"$ "+parseFloat(value).toFixed(2):value}static#excelDateToJsDate(excelSerial){const jsEpoch=new Date(Date.UTC(1899,11,30)),isSerial="number"==typeof excelSerial||!isNaN(excelSerial),days=parseFloat(excelSerial);return!isSerial||isNaN(days)?excelSerial:new Date(jsEpoch.getTime()+864e5*days)}#getDataFromTagName(tagName){let value=tagName.getElementsByTagName("v")[0]?.textContent;const type=tagName.getAttribute("t"),styleIndex=parseInt(tagName.getAttribute("s"),10),location=tagName.getAttribute("r");if(this.#mergedCells.hasOwnProperty(location))return{value:value,location:location,inMerged:!0,anchorLocation:this.#mergedCells[location]};switch(type){case"s":value=this.#sharedStrings?.[value]??value;break;case"b":value="1"===value;break;case"e":value=`#ERROR(${value})`;break;case"inlineStr":{const inlineStr=tagName.getElementsByTagName("is")[0];value=inlineStr?.getElementsByTagName("t")[0]?.textContent??"";break}}return value=this.#applyStyle(styleIndex,value),{value:value,location:location,inMerged:!1,anchorLocation:null}}#setMergedCells(doc){const cellRegex=/^([A-Z]+)(\d+)$/i,mergeElms=doc.querySelectorAll("mergeCells > mergeCell");for(const elm of mergeElms){const attrs=elm.getAttribute("ref").split(":"),dataHolder=attrs[0];let[,startCol,startRow]=attrs[0].match(cellRegex),[,endCol,endRow]=attrs[1].match(cellRegex);startCol=XLSX2JSON.#columnNameToNumber(startCol),startRow=Number(startRow),endCol=XLSX2JSON.#columnNameToNumber(endCol),endRow=Number(endRow);const minCol=Math.min(startCol,endCol),maxCol=Math.max(startCol,endCol),minRow=Math.min(startRow,endRow),maxRow=Math.max(startRow,endRow);for(let col=minCol;col<=maxCol;col++){const colLetter=XLSX2JSON.#columnNumberToName(col);for(let row=minRow;row<=maxRow;row++){const cellId=`${colLetter}${row}`;cellId!==dataHolder&&(this.#mergedCells[cellId]=dataHolder)}}}}async#getJSON(xmlname){const sheetDoc=await this.#getXMLdoc(xmlname);this.#setMergedCells(sheetDoc);const anchorValues={},anchorCells=new Set(Object.values(this.#mergedCells)),rowMap=new Map,uniqueRowIdCol=Symbol("__row__"),rows=sheetDoc.getElementsByTagName("row"),jsonData=[];for(const row of rows){const columns=row.getElementsByTagName("c"),rowNumber=parseInt(row.getAttribute("r"));if(rowNumber<this.#startingRow){for(const column of columns){const location=column.getAttribute("r");if(anchorCells.has(location)){const{value:value}=this.#getDataFromTagName(column);anchorValues[location]=value}}continue}const tmpObj={[uniqueRowIdCol]:rowNumber};for(const column of columns){let{value:value,location:location,inMerged:inMerged,anchorLocation:anchorLocation}=this.#getDataFromTagName(column);if(inMerged){const anchorCol=XLSX2JSON.#columnNameToNumber(anchorLocation.replace(/\d+/,"")),anchorRow=parseInt(anchorLocation.match(/\d+/)[0]),cellCol=XLSX2JSON.#columnNameToNumber(location.replace(/\d+/,""));if(cellCol<this.#startingColumn||this.#endingColumn&&cellCol>this.#endingColumn)continue;if(anchorCol>=this.#startingColumn&&anchorRow>=this.#startingRow&&(!this.#endingColumn||anchorCol<=this.#endingColumn)){const anchorData=anchorRow===rowNumber?tmpObj:rowMap.get(anchorRow);tmpObj[cellCol]=anchorData?.[anchorCol]??null}else tmpObj[cellCol]=anchorValues[anchorLocation]??null;continue}const cellCol=XLSX2JSON.#columnNameToNumber(location.replace(/\d+/,""));cellCol<this.#startingColumn||this.#endingColumn&&cellCol>this.#endingColumn?anchorCells.has(location)&&(anchorValues[location]=value):tmpObj[cellCol]=value}rowMap.set(rowNumber,tmpObj),jsonData.push(tmpObj)}return jsonData.sort((a,b)=>a[uniqueRowIdCol]-b[uniqueRowIdCol])}#formatJSON(data){if(!Array.isArray(data)||0===data.length)return[];const headerRow=this.#hasHeader?data[0]:{};let missingColSuffix=0;if(!this.#hasHeader||this.#relaxValidation)for(let index=this.#hasHeader?1:0;index<data.length;index++)Object.keys(data[index]).forEach(id=>{headerRow.hasOwnProperty(id)||(headerRow[id]=`missing_header_${missingColSuffix}`,missingColSuffix++)});if(this.#hasHeader){const seen={};Object.values(headerRow).forEach(item=>seen[item]=!1);for(const key in headerRow){const val=headerRow[key];let suffix=0;if(seen.hasOwnProperty(val)){if(!0===seen[val]){let newColName=`${val}_${suffix}`;for(;seen.hasOwnProperty(newColName);)suffix++,newColName=`${val}_${suffix}`;console.warn(`Column name '${val}' in column-${XLSX2JSON.#columnNumberToName(key)} already exists changed it to ${newColName}`),headerRow[key]=newColName,seen[newColName]=!0}seen[val]=!0}}}const headerKeys=Object.keys(headerRow),arrObj=[];for(let index=this.#hasHeader?1:0;index<data.length;index++){const tmpObj={};for(const id of headerKeys)tmpObj[headerRow[id]]=data[index][id]??null;arrObj.push(tmpObj)}return arrObj}
/**
     * Parses the loaded array buffer into JSON.
     * @note Resets all configs set for this, so that new reads from same parser can be done with new configs.
     * @returns {Promise<Object>} JSON representation of XLSX
     */async load(){const sheetLocation=this.#sheetMapping[this.#sheetName];let jsonData=await this.#getJSON(sheetLocation);return jsonData=this.#formatJSON(jsonData),jsonData=jsonData.filter(row=>!Object.values(row).every(val=>null===val||"string"==typeof val&&""===val.trim())),this.#resetConfig(),jsonData}async#debugShowXML(xmlname){console.log(xmlname);const sheetDoc=await this.#getXMLdoc(xmlname);console.log(sheetDoc)}}const constructorKey=Symbol("XML2JSON");
/**
 * XML2JSON
 * --------
 * Public API for parsing JSON from XML like string.
 *
 * Supports reading from string only.
 *
 * Features:
 * - Preserves attributes if requested
 * - Validates well-formed XML before parsing
 * - Converts XML elements to nested JSON objects
 * - Handles multiple children with the same tag by converting them to arrays
 * - Collects element text content under `#text` key
 *
 * Example:
 * ```js
 * const parser = XML2JSON.from(xmlFileInput);
 * const jsonData = parser
 *     .preserveAttributes()
 *     .load();
 * console.log(jsonData);
 * ```
 */class XML2JSON{#data=null;#preserveAttributes=!1;
/**
     * @private
     * Creates a new XML2JSON instance.
     * Do not call directly — use {@link XML2JSON.from}.
     */
constructor(passedKey){return passedKey!==constructorKey&&HTMLOutput.showError("Cannot call XML2JSON with 'new'. Call static function from()."),this}
/**
     * Preserve XML attributes in the output JSON.
     *
     * Attributes will be stored under keys prefixed with `@`, e.g.,
     * `<person age="30">` → `{ "person": { "@age": "30" } }`
     * @returns {XML2JSON} this (for chaining)
     */
preserveAttributes(){return this.#preserveAttributes=!0,this}
/**
     * Reads XML input from a string.
     * @param {string} xmlString
     * @returns {XML2JSON} A configured parser instance.
     * @throws Error if input is invalid or not an XML file.
     */
static from(xmlString){ParserValidator.validateDataType(xmlString,ParserValidator.dataTypes.string);const tmpObj=new XML2JSON(constructorKey);return tmpObj.#data=(new DOMParser).parseFromString(xmlString,"application/xml"),XML2JSON.#validateWellFormedness(tmpObj.#data),tmpObj}
/**
     * @private
     * Validates that the XML DOM is well-formed.
     * @param {Document} dom - Parsed XML DOM
     * @throws Error if XML contains parsing errors
     */static#validateWellFormedness(dom){const errorDOM=dom.getElementsByTagName("parsererror");errorDOM.length>0&&HTMLOutput.showError(`\nError in parsing XML : ${errorDOM[0].textContent}`)}
/**
     * Converts the loaded XML into JSON.
     *
     * Rules:
     * - Node names are keys
     * - Text content stored under `#text`
     * - Attributes (if preserved) stored under `@attributeName`
     * - Multiple children with same tag → array of objects
     *
     * After parsing, configuration resets to defaults incase another load is required.
     * @returns {Object} JSON representation of the XML
     */load(){const result=this.#createJSON(this.#data.documentElement);return this.#preserveAttributes=!1,result}
/**
     * @private
     * Recursively converts an XML DOM node to JSON.
     *
     * Rules:
     * - Node names are keys
     * - Text content stored under `#text`
     * - Attributes (if preserved) stored under `@attributeName`
     * - Multiple children with same tag → array of objects
     *
     * @param {Element} dom - XML DOM element
     * @returns {Object} JSON object for this node
     */#createJSON(dom){const obj={},domNodeName=dom.nodeName;if(!0===this.#preserveAttributes&&dom.attributes.length>0&&(obj[domNodeName]={},Array.from(dom.attributes).forEach(attr=>obj[domNodeName][`@${attr.nodeName}`]=attr.nodeValue)),0!==dom.children.length){let fullContent=dom.innerHTML;const currentObj=obj[domNodeName]||{};for(const child of dom.children){fullContent=fullContent.replace(child.outerHTML,"");const childName=child.nodeName,parsedChild=this.#createJSON(child);currentObj.hasOwnProperty(childName)?(Array.isArray(currentObj[childName])||(currentObj[childName]=[currentObj[childName]]),currentObj[childName].push(parsedChild[childName])):currentObj[childName]=parsedChild[childName]}return currentObj["#text"]=fullContent.trim().length>0?fullContent:"",{[domNodeName]:currentObj}}return obj.hasOwnProperty(domNodeName)?obj[domNodeName]["#text"]=dom.textContent:obj[domNodeName]=dom.textContent,obj}}export{CSV2JSON,JSON2JSON,XLSX2JSON,XML2JSON};