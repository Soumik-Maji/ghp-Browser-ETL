/**
 * Returns a TextDecoder for the given content type.
 * Extracts charset= from MIME type or defaults to UTF-8.
 * @param {string} contentType MIME type (e.g. "text/html; charset=utf-8").
 * @returns {TextDecoder} Configured decoder instance.
 */
function getDecoder(contentType){const match=contentType.match(/charset=([^;]+)/i),encoding=match?.[1]?.toLowerCase()||"utf-8";return new TextDecoder(encoding)}
/**
 * decodes array buffer data to string data with the provided content type.
 * @param {ArrayBuffer} arrayBufferData
 * @param {string} contentType MIME type (e.g. "text/html; charset=utf-8").
 * @returns {string}
 */function getStringFromArrayBuffer(arrayBufferData,contentType){if(void 0===contentType)throw new Error("contentType is undefined. Provide one for this function to work.");return getDecoder(contentType).decode(arrayBufferData)}
/**
 * Abstract parent class for all other Strategy classes.
 */class StrategyInterface{constructor(){if(new.target===StrategyInterface)throw new Error("Cannot create instance of abstract class.")}readAsText(){throw new Error("Method not implemented.")}readAsBuffer(){throw new Error("Method not implemented.")}}class FileInputStrategy extends StrategyInterface{#input;constructor(input){if(super(),!(input instanceof HTMLInputElement&&"file"===input.type))throw new Error("Input type is not HTML file input.");if(0===input.files.length)throw new Error("No file given in HTML file input.");this.#input=input}async readAsText(){return getStringFromArrayBuffer(await this.readAsBuffer(),this.#input.files[0].type)}async readAsBuffer(){const fr=new FileReader;return fr.readAsArrayBuffer(this.#input.files[0]),new Promise((resolve,reject)=>{fr.onload=()=>{resolve(fr.result)},fr.onerror=err=>{reject(err)}})}}class FilePathStrategy extends StrategyInterface{#filepath;#contentType;constructor(input){if(super(),"string"!=typeof input)throw new Error("Input is not a file path.");this.#filepath=input}async readAsText(){return getStringFromArrayBuffer(await this.readAsBuffer(),this.#contentType)}async readAsBuffer(){const response=await fetch(this.#filepath);if(!response.ok)throw new Error(`HTTP error! Resource not found at ${this.#filepath}. Status: ${response.status}`);return this.#contentType=response.headers.get("Content-Type")||"",await response.arrayBuffer()}}class RawStringStrategy extends StrategyInterface{#text;constructor(input){if(super(),"string"!=typeof input)throw new Error("Input type is not string.");this.#text=input}readAsText(){return this.#text}readAsBuffer(){return(new TextEncoder).encode(this.#text)}}class TextAreaStrategy extends RawStringStrategy{constructor(input){if(!(input instanceof HTMLTextAreaElement))throw new Error("Input type is not HTML text area.");super(input.value)}}const constructorKey=Symbol("ReadFile");
/**
 * Class to take the file location & strategy on how to read the file
 *
 * Check ReadFile.Strategy to know the strategies
 */class ReadFile{
/**
     * Enum to provide easy access to specific strategies
     */
static Strategy=Object.freeze({HTMLInputElement:FileInputStrategy,HTMLTextArea:TextAreaStrategy,RawString:RawStringStrategy,FilePath:FilePathStrategy});#readerStrategy;constructor(passedKey){if(passedKey!==constructorKey)throw new Error("Cannot call ReadFile with 'new'. Call static function from().");return this.#readerStrategy=null,this}
/**
     * @static function to create instance & record the strategy
     * @param {ReadFile.Strategy} strategy
     * @param {string} location
     * @returns {ReadFile} chain with getString or getArrayBuffer to get the file data
     */static from(strategy,location){if(!Object.values(ReadFile.Strategy).includes(strategy))throw new Error("Strategy not present.");const tmpObj=new ReadFile(constructorKey);return tmpObj.#readerStrategy=new strategy(location),tmpObj}
/**
     * returns data in string format
     * @returns {Promise<string>}
     */async getString(){return await this.#readerStrategy.readAsText()}
/**
     * returns data in Array Buffer format
     * @returns {Promise<ArrayBuffer>}
     */async getArrayBuffer(){return await this.#readerStrategy.readAsBuffer()}}export{ReadFile,getStringFromArrayBuffer};