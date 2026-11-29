const DataTypes=Object.freeze({string:"string",number:"number",boolean:"boolean",object:"object",function:"function"});
/**
 * throws error if the data type not matched with above provided types
 * @param {*} n
 * @param {DataTypes} type
 * @param {string} customMsg
 */function validateDataType(n,type,customMsg=void 0){if(customMsg=customMsg?`\n${customMsg}`:"",!(type in DataTypes))throw new Error(`Invalid data type passed. Only below ones can be verified.\n${JSON.stringify(DataTypes,null,2)}${customMsg}`);if(typeof n!==type)throw new Error(`Data type of "${n}" is not ${type}.${customMsg}`)}
/**
 * throws Error if column name not present in any Object. checked via columns member
 * @param {string[]} columnsPresent
 * @param {string} columnName
 * @param {string} customMsg
 */function validateColumnPresence(columnsPresent,columnName,customMsg=void 0){if(customMsg=customMsg?`\n${customMsg}`:"",validateDataType(columnName,DataTypes.string),""===(columnName=columnName.trim()))throw new Error(`Column Name must be a non-empty String${customMsg}`);if(!columnsPresent.includes(columnName))throw new Error(`"${columnName}" - No such column in data${customMsg}`)}const newColumnAdditionPattern=/^[a-zA-Z][a-zA-Z0-9_]*$/;
/**
 * throws Error if column name does not match regex pattern /^[a-zA-Z][a-zA-Z0-9_]*$/
 *
 * column name must start with a letter, then it can have either letters, underscores & numbers only, nothing else.
 * @param {string[]} columnsPresent
 * @param {string} columnName
 * @param {string} customMsg
 */function validateNewColumn(columnsPresent,columnName,customMsg=void 0){if(customMsg=customMsg?`\n${customMsg}`:"",validateDataType(columnName,DataTypes.string),!newColumnAdditionPattern.test(columnName))throw new Error(`"${columnName}" is not a valid column name to use.${customMsg}`);if(columnsPresent.includes(columnName))throw new Error(`"${columnName}" - already exists in data.${customMsg}`)}
/**
 * validates if column name is string
 * @param {string} columnName
 * @param {RegExp} pattern
 * @param {string} customMsg
 */function validateColumnName(columnName,customMsg=void 0){customMsg=customMsg?`\n${customMsg}`:"",validateDataType(columnName,DataTypes.string)}function append(arr,{appendRelations:appendRelations,currentColumns:currentColumns}){const{source:source,relations:relations}=appendRelations,src=source.execute()[unsafeData],srcLength=src.length,relationsLength=relations.length,targetDataStructure={};currentColumns.forEach(key=>targetDataStructure[key]=null);for(let i=0;i<srcLength;i++){const row=src[i],newRow={...targetDataStructure};for(let j=0;j<relationsLength;j++){const relation=relations[j];newRow[relation.tgt]=row[relation.src]}arr.push(newRow)}return arr}
/**
 * This class generates the configuration object for Appending/ Mapping.
 * More flexible version of union, where source & target tables can have different table structures.
 * Call static method setSource() with source ObjectArray instance for creating a instance of this class.
 * Then chain the set() method to set which source column needs to be mapped to which target column.
 */class AppendGenerator{#source;#relations;#srcColumns;constructor(passedKey){if(passedKey!==privateConstructorKey)throw new Error("Cannot initialize AppendGenerator using 'new'. Call static method setSource() instead.");this.#source=null,this.#relations=[],this.#srcColumns=null}
/**
     * create mapper & set the source object of mapper
     * @param {ObjectArray} src
     * @returns {AppendGenerator}
     */static setSource(src){if(!(src instanceof ObjectArray))throw new Error("Source must be an ObjectArray instance.");const tmpObj=new AppendGenerator(privateConstructorKey);return tmpObj.#source=src,tmpObj.#srcColumns=src.columns,tmpObj}
/**
     * creates the relation between the target & source columns
     * @param {string} tgtCol target column name
     * @param {string} srcCol source column name
     * @returns {AppendGenerator}
     */set(tgtCol,srcCol){if(validateDataType(tgtCol,DataTypes.string),validateDataType(srcCol,DataTypes.string),this.#relations.some(item=>item.tgt===tgtCol))throw new Error(`Cannot use target column '${tgtCol}' more than once.`);return validateColumnPresence(this.#srcColumns,srcCol,"This column was not found in the source provied to mapping generator."),this.#relations.push(Object.freeze({tgt:tgtCol,src:srcCol})),this}
/**
     * make source & relations immutable & return
     * @returns immutable mapping configuration
     */build(){if(0===this.#relations.length)throw new Error("There is no column mapping present.");return Object.freeze({source:this.#source,relations:Object.freeze(this.#relations)})}}
/**
 * - Wraps the object with get, delete, set & modify traps.
 * - Creates a shallow copy for the objects inside array (because of map function) to wrap it with proxies & then freeze it.
 * - Currently works for my usecases, but still very fragile by design.
 */class JsonModifier{constructor(){throw new Error("Cannot create object of JsonModifier. Use the static functions - arrayOfObjectsProxy() or objectProxy().")}
/**
     * apply get, delete, set & modify proxy on the objects in an array of objects
     * and return a freezed version of array
     * @param {Array} arrayData
     * @returns original array of objects with the proxy applied on objects
     */static arrayOfObjectsProxy(arrayData,{getProxy:getProxy=!0,deleteProxy:deleteProxy=!0,setProxy:setProxy=!0,modifyProxy:modifyProxy=!0}={}){return Object.freeze(arrayData.map(item=>JsonModifier.objectProxy(item,{getProxy:getProxy,deleteProxy:deleteProxy,setProxy:setProxy,modifyProxy:modifyProxy})))}
/**
     * apply get, delete, set & modify proxy on the provided object
     * @param {Object} obj target object on which proxy is to be applied
     * @param {options} param1 options parameter. by default everything is "true"
     * @returns original object with the proxy applied on it
     */static objectProxy(obj,{getProxy:getProxy=!0,deleteProxy:deleteProxy=!0,setProxy:setProxy=!0,modifyProxy:modifyProxy=!0}={}){return new Proxy(obj,{get(obj,prop){if(getProxy&&!obj.hasOwnProperty(prop))throw new Error(`'${prop}' property not present in object.`);return Reflect.get(obj,prop,obj)},deleteProperty(obj,prop){if(deleteProxy){if(!obj.hasOwnProperty(prop))throw new Error(`No '${prop}' property to delete from object.`);throw new Error(`Cannot delete '${prop}' property of the object.`)}return Reflect.deleteProperty(obj,prop)},set(obj,prop,newVal){const isPropertyAvailable=obj.hasOwnProperty(prop);if(setProxy&&!isPropertyAvailable)throw new Error(`Cannot create new property '${prop}'.`);if(modifyProxy&&isPropertyAvailable)throw new Error(`Cannot modify property '${prop}' here.`);return Reflect.set(obj,prop,newVal,obj)}})}}function explode(arr,{columnName:columnName}){const len=arr.length;for(let i=0;i<len;i++){const row=arr[i],cell=row[columnName],cellLength=cell.length;row[columnName]=cell[0];for(let j=1;j<cellLength;j++)arr.push({...row,[columnName]:cell[j]})}return arr}function rename(arr,{oldKey:oldKey,newKey:newKey}){const len=arr.length;for(let i=0;i<len;i++){const row=arr[i],oldValue=row[oldKey];delete row[oldKey],row[newKey]=oldValue}return arr}function filter(arr,{customFilter:customFilter}){const len=arr.length;if(0===len)return[];validateDataType(customFilter(JsonModifier.objectProxy(arr[0])),DataTypes.boolean,"Filter function does not return boolean");let writeIndex=0;for(let i=0;i<len;i++){const row=arr[i];customFilter(row)&&(arr[writeIndex]=row,writeIndex++)}return arr.length=writeIndex,arr}function updateColumn(arr,{columnName:columnName,transformationFunction:transformationFunction}){const len=arr.length;if(0===len)return[];transformationFunction(JsonModifier.objectProxy(arr[0]));for(let i=0;i<len;i++){const row=arr[i];row[columnName]=transformationFunction(row)}return arr}function addColumn(arr,{columnName:columnName,transformationFunction:transformationFunction}){const len=arr.length;if(0===len)return[];transformationFunction(JsonModifier.objectProxy(arr[0]));for(let i=0;i<len;i++){const row=arr[i];row[columnName]=transformationFunction(row)}return arr}function select(arr,{columnNames:columnNames,currentColumns:currentColumns}){const columnsToDelete=currentColumns.filter(col=>!columnNames.includes(col)),len=arr.length;for(let i=0;i<len;i++){const row=arr[i];columnsToDelete.forEach(key=>delete row[key])}return arr}function drop(arr,{columnNames:columnNames}){const len=arr.length;for(let i=0;i<len;i++){const row=arr[i];columnNames.forEach(key=>delete row[key])}return arr}function take(arr,{limit:limit,offset:offset}){let writeIndex=0;for(let i=offset;i<offset+limit;i++)arr[writeIndex]=arr[i],writeIndex++;return arr.length=writeIndex,arr}function deduplicate(arr,{deduplicationConfig:deduplicationConfig}){const{columns:columns,resolveFunction:resolveFunction}=deduplicationConfig,len=arr.length;if(0===len)return[];const colLen=columns.length,uniques=new Map;for(let i=0;i<len;i++){const item=arr[i];let key="";for(let j=0;j<colLen;j++)key+=(j?"":"")+item[columns[j]];let group=uniques.get(key);group||(group=[],uniques.set(key,group)),group.push(item)}const keyForCheck=uniques.keys().next().value;resolveFunction(JsonModifier.arrayOfObjectsProxy(uniques.get(keyForCheck)));let writeIndex=0;for(const value of uniques.values()){const resolvedRow=resolveFunction(value);if(!resolvedRow||"object"!=typeof resolvedRow||Array.isArray(resolvedRow))throw new Error("Resolve function must return a single object");if(!value.includes(resolvedRow))throw new Error("Resolve function must return an unmodified row from the duplicate group");arr[writeIndex++]=resolvedRow}return arr.length=writeIndex,arr}
/**
 * This class generates the configuration object for Deduplicating.
 * Call static method setDeduplicatingColumns() with columns to deduplicate (spread operator syntax) for creating a instance of this class.
 * Then OPTIONALLY chain setResolveFunction() or it's convenience wrappers max, min, last (default is first) method to specify which row to keep.
 */class DeduplicateGenerator{#columns;#resolveFunction;#isResolveSet;constructor(passedKey){if(passedKey!==privateConstructorKey)throw new Error("Cannot initialize DeduplicateGenerator using 'new'. Call static method setDeduplicatingColumns() instead.");this.#columns=[],this.#resolveFunction=item=>item[0],this.#isResolveSet=!1}
/**
     * sets the columns on which deduplication needs to be done. default return row is first.
     * @param  {...any} columns
     * @returns {DeduplicateGenerator}
     */static setDeduplicatingColumns(...columns){columns.forEach(col=>validateDataType(col,DataTypes.string));const tmpObj=new DeduplicateGenerator(privateConstructorKey);return tmpObj.#columns=[...new Set(columns)],tmpObj}
/**
     * set the resolve function by which specific unqiue row is returned. default is first row.
     * @param {Function} resolveFunction
     * @returns {DeduplicateGenerator}
     */setResolveFunction(resolveFunction){if(this.#isResolveSet)throw new Error("Cannot set resolve function more than once in DeduplicateGenerator.");return validateDataType(resolveFunction,DataTypes.function),this.#resolveFunction=resolveFunction,this.#isResolveSet=!0,this}
/**
     * make deduplication data immutable & return
     * @returns immutable deduplication data
     */build(){return Object.freeze({columns:this.#columns,resolveFunction:this.#resolveFunction})}
/**
     * returns the maximum of the duplication group
     * @param {String} columnName
     * @returns {DeduplicateGenerator} maximum deduplicated row
     */
max(columnName){return this.setResolveFunction(arr=>{let maxItem=null,comparatorFunc=null;const len=arr.length;for(let i=0;i<len;i++){const cellValue=arr[i][columnName];null==cellValue||Number.isNaN(cellValue)||(null!==comparatorFunc?maxItem=comparatorFunc(maxItem,arr[i]):(comparatorFunc="number"==typeof cellValue||cellValue instanceof Date?(a,b)=>a[columnName]>b[columnName]?a:b:(a,b)=>a[columnName].toString().localeCompare(b[columnName].toString())>0?a:b,maxItem=arr[i]))}return maxItem??arr[0]})}
/**
     * returns the minimum of the duplication group
     * @param {String} columnName
     * @returns {DeduplicateGenerator} minimum deduplicated row
     */min(columnName){return this.setResolveFunction(arr=>{let minItem=null,comparatorFunc=null;const len=arr.length;for(let i=0;i<len;i++){const cellValue=arr[i][columnName];null==cellValue||Number.isNaN(cellValue)||(null!==comparatorFunc?minItem=comparatorFunc(minItem,arr[i]):(comparatorFunc="number"==typeof cellValue||cellValue instanceof Date?(a,b)=>a[columnName]<b[columnName]?a:b:(a,b)=>a[columnName].toString().localeCompare(b[columnName].toString())<0?a:b,minItem=arr[i]))}return minItem??arr[0]})}
/**
     * @returns {DeduplicateGenerator} last row of the deduplication group
     */last(){return this.setResolveFunction(arr=>arr[arr.length-1])}}function groupBy(arr,{groupingConfig:groupingConfig}){const{groupingColumns:groupingColumns,logics:logics}=groupingConfig,len=arr.length;if(0===len)return[];const aggregatingColumns=[...new Set(logics.map(l=>l.column).filter(c=>""!==c))],groups=new Map;for(let i=0;i<len;i++){const item=arr[i],keyObj={};groupingColumns.forEach(col=>keyObj[col]=item[col]);const key=JSON.stringify(keyObj);let groupValue=groups.get(key);groupValue||(groupValue=[],groups.set(key,groupValue));const tmpObj={};aggregatingColumns.forEach(col=>tmpObj[col]=item[col]),groupValue.push(tmpObj)}const newData=[];for(const[key,groupValue]of groups){const tmpObj=JSON.parse(key);for(const{column:column,alias:alias,aggFunc:aggFunc}of logics){const aggResult=aggFunc(groupValue.map(item=>item[column]));tmpObj[alias]=aggResult}newData.push(tmpObj)}return newData}
/**
 * This class generates the configuration object for GroupBy.
 * Call static method setGroupingColumns() with column names to group by for creating a instance of this class.
 * Then OPTIONALLY chain the customAggregator() method or it's convenience wrappers count, sum, avg, max, min to use the aggregators.
 */class GroupByGenerator{#columns;#logics;constructor(passedKey){if(passedKey!==privateConstructorKey)throw new Error("Cannot initialize GroupByGenerator using 'new'. Call static method setGroupingColumns() instead.");this.#columns=[],this.#logics=[]}
/**
     * create group & set the grouping columns of group
     * @param  {...string} columnNames
     * @returns {GroupByGenerator}
     */static setGroupingColumns(...columnNames){if(columnNames.length<=0)throw new Error("No column names to group by.");columnNames.forEach(col=>validateDataType(col,DataTypes.string,"Grouping column name is not string."));const tmpObj=new GroupByGenerator(privateConstructorKey);return tmpObj.#columns=[...new Set(columnNames)],tmpObj}
/**
     * stacks the logics for grouping
     * @param {string} column
     * @param {string} alias
     * @param {function} aggregationFunction
     * @returns {GroupByGenerator}
     */customAggregator(column,alias,aggregationFunction){if(validateDataType(column,DataTypes.string,"Aggregation column name is not string."),validateDataType(alias,DataTypes.string,"Alias for aggregation column is not string."),validateDataType(aggregationFunction,DataTypes.function,"Aggregation function is not function."),this.#logics.some(lg=>lg.alias===alias))throw new Error(`Cannot use same alias ${alias} twice`);return this.#logics.push(Object.freeze({column:column,alias:alias,aggFunc:aggregationFunction})),this}
/**
     * make logics immutable & return
     * @returns immutable logics
     */build(){return Object.freeze({groupingColumns:this.#columns,logics:Object.freeze(this.#logics)})}
/**
     * creates count aggregator
     * @param {string} columnName
     * @param {string} [alias]
     * @returns {GroupByGenerator}
     */
count(columnName,alias){if(null==columnName||""===columnName){alias??="count_all";const aggFunc=arr=>arr.length;return this.#logics.push(Object.freeze({column:"",alias:alias,aggFunc:aggFunc,ignore:!0})),this}return this.customAggregator(columnName,alias??`count_${columnName}`,arr=>{let len=arr.length,count=0;for(let i=0;i<len;i++){const elm=arr[i];null!=elm&&count++}return count})}
/**
     * creates count aggregator
     * @param {string} columnName
     * @param {string} [alias]
     * @returns {GroupByGenerator}
     */collectList(columnName,alias){return this.customAggregator(columnName,alias??`collectList_${columnName}`,arr=>arr)}
/**
     * creates sum aggregator
     * @param {string} columnName
     * @param {string} [alias]
     * @returns {GroupByGenerator}
     */sum(columnName,alias){return this.customAggregator(columnName,alias??`sum_${columnName}`,arr=>{let len=arr.length,total=0;for(let i=0;i<len;i++){const elm=arr[i];if(null!=elm&&!Number.isNaN(elm)){if("number"!=typeof elm)throw new Error(`${columnName} has non-numerical data in sum: ${elm}`);total+=elm}}return total})}
/**
     * creates average aggregator
     * @param {string} columnName
     * @param {string} [alias]
     * @returns {GroupByGenerator}
     */avg(columnName,alias){return this.customAggregator(columnName,alias??`avg_${columnName}`,arr=>{let total=0,lenNumeric=0,len=arr.length;for(let i=0;i<len;i++){const elm=arr[i];if(null!=elm&&!Number.isNaN(elm)){if("number"!=typeof elm)throw new Error(`${columnName} has non-numerical data in average: ${elm}`);total+=elm,lenNumeric++}}return lenNumeric>0?total/lenNumeric:null})}
/**
     * creates maximum aggregator
     * @param {string} columnName
     * @param {string} [alias]
     * @returns {GroupByGenerator}
     */max(columnName,alias){return this.customAggregator(columnName,alias??`max_${columnName}`,arr=>{let maxVal=null,len=arr.length,comparatorFunc=null;for(let i=0;i<len;i++){const elm=arr[i];null==elm||Number.isNaN(elm)||(null!==comparatorFunc?maxVal=comparatorFunc(maxVal,elm):(comparatorFunc="number"==typeof elm||elm instanceof Date?(a,b)=>a>b?a:b:(a,b)=>a.toString().localeCompare(b.toString())>0?a:b,maxVal=elm))}return maxVal})}
/**
     * creates minimum aggregator
     * @param {string} columnName
     * @param {string} [alias]
     * @returns {GroupByGenerator}
     */min(columnName,alias){return this.customAggregator(columnName,alias??`min_${columnName}`,arr=>{let minVal=null,len=arr.length,comparatorFunc=null;for(let i=0;i<len;i++){const elm=arr[i];null==elm||Number.isNaN(elm)||(null!==comparatorFunc?minVal=comparatorFunc(minVal,elm):(comparatorFunc="number"==typeof elm||elm instanceof Date?(a,b)=>a<b?a:b:(a,b)=>a.toString().localeCompare(b.toString())<0?a:b,minVal=elm))}return minVal})}}function getJoinColumns(leftCols,rightCols){const duplicates=leftCols.filter(col=>rightCols.includes(col));if(duplicates.length>0){const leftMapping=leftCols.reduce((acc,col)=>(acc[col]=duplicates.includes(col)?`LEFT.${col}`:col,acc),{}),rightMapping=rightCols.reduce((acc,col)=>(acc[col]=duplicates.includes(col)?`RIGHT.${col}`:col,acc),{});return{duplicateColumnFound:!0,leftMapping:leftMapping,rightMapping:rightMapping,allColumns:[...Object.values(leftMapping),...Object.values(rightMapping)]}}return{duplicateColumnFound:!1,leftMapping:Object.fromEntries(leftCols.map(c=>[c,c])),rightMapping:Object.fromEntries(rightCols.map(c=>[c,c])),allColumns:[...leftCols,...rightCols]}}function mergeRows(leftRow,leftMapping,rightRow,rightMapping,duplicateColumnFound){if(duplicateColumnFound){const merged={};for(const k in leftRow)merged[k in leftMapping?leftMapping[k]:k]=leftRow[k];for(const k in rightRow)merged[k in rightMapping?rightMapping[k]:k]=rightRow[k];return merged}return{...leftRow,...rightRow}}function innerJoin(left,{right:right,joinCondition:joinCondition,duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping}){right=Array.isArray(right)?right:right.execute()[unsafeData];const retval=[],leftLength=left.length,rightLength=right.length;if(0===leftLength||0===rightLength)return[];validateDataType(joinCondition(JsonModifier.objectProxy(left[0]),JsonModifier.objectProxy(right[0])),DataTypes.boolean,"Join condition function does not return boolean");for(let li=0;li<leftLength;li++){const leftRow=left[li];for(let ri=0;ri<rightLength;ri++){const rightRow=right[ri];joinCondition(leftRow,rightRow)&&retval.push(mergeRows(leftRow,leftMapping,rightRow,rightMapping,duplicateColumnFound))}}return retval}function leftJoin(left,{right:right,joinCondition:joinCondition,duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping}){const rightColumns=(right=right.execute()).columns;right=right[unsafeData];const emptyRightRow={},rightColumnsLength=rightColumns.length;for(let i=0;i<rightColumnsLength;i++)emptyRightRow[rightColumns[i]]=null;const retval=[],leftLength=left.length,rightLength=right.length;if(0===leftLength)return[];if(0===rightLength){for(let li=0;li<leftLength;li++)retval.push(mergeRows(left[li],leftMapping,emptyRightRow,rightMapping,duplicateColumnFound));return retval}validateDataType(joinCondition(JsonModifier.objectProxy(left[0]),JsonModifier.objectProxy(right[0])),DataTypes.boolean,"Join condition function does not return boolean");for(let li=0;li<leftLength;li++){const leftRow=left[li];let matched=!1;for(let ri=0;ri<rightLength;ri++){const rightRow=right[ri];joinCondition(leftRow,rightRow)&&(matched=!0,retval.push(mergeRows(leftRow,leftMapping,rightRow,rightMapping,duplicateColumnFound)))}matched||retval.push(mergeRows(leftRow,leftMapping,emptyRightRow,rightMapping,duplicateColumnFound))}return retval}function rightJoin(left,{right:right,joinCondition:joinCondition,duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping}){right=right.execute()[unsafeData];const emptyLeftRow={},leftColumns=Object.keys(leftMapping),leftColumnsLength=leftColumns.length;for(let i=0;i<leftColumnsLength;i++)emptyLeftRow[leftColumns[i]]=null;const retval=[],leftLength=left.length,rightLength=right.length;if(0===rightLength)return[];if(0===leftLength){for(let ri=0;ri<rightLength;ri++)retval.push(mergeRows(emptyLeftRow,leftMapping,right[ri],rightMapping,duplicateColumnFound));return retval}validateDataType(joinCondition(JsonModifier.objectProxy(left[0]),JsonModifier.objectProxy(right[0])),DataTypes.boolean,"Join condition function does not return boolean");for(let ri=0;ri<rightLength;ri++){const rightRow=right[ri];let matched=!1;for(let li=0;li<leftLength;li++){const leftRow=left[li];joinCondition(leftRow,rightRow)&&(matched=!0,retval.push(mergeRows(leftRow,leftMapping,rightRow,rightMapping,duplicateColumnFound)))}matched||retval.push(mergeRows(emptyLeftRow,leftMapping,rightRow,rightMapping,duplicateColumnFound))}return retval}function leftAnti(left,{right:right,joinCondition:joinCondition}){right=Array.isArray(right)?right:right.execute()[unsafeData];const retval=[],leftLength=left.length,rightLength=right.length;if(0===leftLength)return[];if(0===rightLength)return left;validateDataType(joinCondition(JsonModifier.objectProxy(left[0]),JsonModifier.objectProxy(right[0])),DataTypes.boolean,"Join condition function does not return boolean");for(let li=0;li<leftLength;li++){const leftRow=left[li];let matched=!1;for(let ri=0;ri<rightLength;ri++){if(joinCondition(leftRow,right[ri])){matched=!0;break}}matched||retval.push(leftRow)}return retval}function rightAnti(left,{right:right,joinCondition:joinCondition}){right=Array.isArray(right)?right:right.execute()[unsafeData];const retval=[],leftLength=left.length,rightLength=right.length;if(0===rightLength)return[];if(0===leftLength)return right;validateDataType(joinCondition(JsonModifier.objectProxy(left[0]),JsonModifier.objectProxy(right[0])),DataTypes.boolean,"Join condition function does not return boolean");for(let ri=0;ri<rightLength;ri++){const rightRow=right[ri];let matched=!1;for(let li=0;li<leftLength;li++){if(joinCondition(left[li],rightRow)){matched=!0;break}}matched||retval.push(rightRow)}return retval}function unionAll(left,{right:right}){const rightLength=(right=right.execute()[unsafeData]).length;for(let i=0;i<rightLength;i++)left.push(right[i]);return left}function fullAnti(left,params){let{right:right,joinCondition:joinCondition,duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping}=params;right=Array.isArray(right)?right:right.execute()[unsafeData];const emptyRightRow={},rightColumns=Object.keys(rightMapping),rightColumnsLength=rightColumns.length;for(let i=0;i<rightColumnsLength;i++)emptyRightRow[rightColumns[i]]=null;const leftAntiJoined=leftAnti(left,{right:right,joinCondition:joinCondition}),leftAntiJoinedLength=leftAntiJoined.length;for(let i=0;i<leftAntiJoinedLength;i++)leftAntiJoined[i]=mergeRows(leftAntiJoined[i],leftMapping,emptyRightRow,rightMapping,duplicateColumnFound);const emptyLeftRow={},leftColumns=Object.keys(leftMapping),leftColumnsLength=leftColumns.length;for(let i=0;i<leftColumnsLength;i++)emptyLeftRow[leftColumns[i]]=null;const rightAntiJoined=rightAnti(left,{right:right,joinCondition:joinCondition}),rightAntiJoinedLength=rightAntiJoined.length;for(let i=0;i<rightAntiJoinedLength;i++)rightAntiJoined[i]=mergeRows(emptyLeftRow,leftMapping,rightAntiJoined[i],rightMapping,duplicateColumnFound),leftAntiJoined.push(rightAntiJoined[i]);return leftAntiJoined}function full(left,params){let{right:right,...rest}=params;right=right.execute()[unsafeData];const fullAntiJoinedData=fullAnti(left,params={right:right,...rest}),innerJoinedData=innerJoin(left,params),fullAntiJoinedLength=fullAntiJoinedData.length;for(let i=0;i<fullAntiJoinedLength;i++)innerJoinedData.push(fullAntiJoinedData[i]);return innerJoinedData}function leftSemi(left,{right:right,joinCondition:joinCondition}){right=right.execute()[unsafeData];const retval=[],leftLength=left.length,rightLength=right.length;if(0===leftLength||0===rightLength)return[];validateDataType(joinCondition(JsonModifier.objectProxy(left[0]),JsonModifier.objectProxy(right[0])),DataTypes.boolean,"Join condition function does not return boolean");for(let li=0;li<leftLength;li++){const leftRow=left[li];let matched=!1;for(let ri=0;ri<rightLength;ri++){if(joinCondition(leftRow,right[ri])){matched=!0;break}}matched&&retval.push(leftRow)}return retval}function rightSemi(left,{right:right,joinCondition:joinCondition}){right=right.execute()[unsafeData];const retval=[],leftLength=left.length,rightLength=right.length;if(0===leftLength||0===rightLength)return[];validateDataType(joinCondition(JsonModifier.objectProxy(left[0]),JsonModifier.objectProxy(right[0])),DataTypes.boolean,"Join condition function does not return boolean");for(let ri=0;ri<rightLength;ri++){const rightRow=right[ri];let matched=!1;for(let li=0;li<leftLength;li++){if(joinCondition(left[li],rightRow)){matched=!0;break}}matched&&retval.push(rightRow)}return retval}function melt(arr,{meltConfig:meltConfig,restColumns:restColumns}){const{sourceColumns:sourceColumns,groupColumnName:groupColumnName,valueColumnName:valueColumnName}=meltConfig,len=arr.length,sourceColsLen=sourceColumns.length,result=new Array(len*sourceColsLen);let idx=0;for(let i=0;i<len;i++){const row=arr[i],baseObj={};for(const col of restColumns)baseObj[col]=row[col];for(let j=0;j<sourceColsLen;j++){const col=sourceColumns[j];result[idx++]={...baseObj,[groupColumnName]:col,[valueColumnName]:row[col]}}}return result}
/**
 * This class generates the configuration object for Melting / Unpivoting.
 * Call fromColumns() static method to create it's instance & set the columns which you want to melt.
 * Then OPTIONALLY chain methods
 * - columnNamesTo() to set the column name for the melting column names. default is "type".
 * - valuesTo() to set the column name for the melting column datas. default is "value".
 *
 * NOTE: not-setting columnNamesTo() & valuesTo() may cause column name collision if they're already present in the data.
 */class MeltGenerator{#sourceColumns;#newGroupColumnName;#newValueColumnName;constructor(passedKey){if(passedKey!==privateConstructorKey)throw new Error("Cannot initialize MeltGenerator using 'new'. Call static method fromColumns() instead.");this.#sourceColumns=[],this.#newGroupColumnName=null,this.#newValueColumnName=null}
/**
     * create Melt & set the column names which need to be melted or unpivoted.
     * @param  {...string} sourceColumns
     * @returns {MeltGenerator}
     */static fromColumns(...sourceColumns){if(sourceColumns.length<=0)throw new Error("No source column names passed for melting.");sourceColumns.forEach(col=>validateDataType(col,DataTypes.string));const tmpObj=new MeltGenerator(privateConstructorKey);return tmpObj.#sourceColumns=Object.freeze(sourceColumns),tmpObj}
/**
     * set the new column name for value column.
     * @param {string} valueColumnName
     * @returns {MeltGenerator}
     */valuesTo(valueColumnName){return validateDataType(valueColumnName,DataTypes.string),this.#newValueColumnName=valueColumnName,this}
/**
     * set the new column name for melting columns.
     * @param {string} groupColumnName
     * @returns {MeltGenerator}
     */columnNamesTo(groupColumnName){return validateDataType(groupColumnName,DataTypes.string),this.#newGroupColumnName=groupColumnName,this}
/**
     * make object immutable & return (source columns array, value column name, group by column name)
     * @returns immutable melting configuration
     */build(){if(null===this.#newValueColumnName&&(this.#newValueColumnName="value"),null===this.#newGroupColumnName&&(this.#newGroupColumnName="type"),this.#newValueColumnName===this.#newGroupColumnName)throw new Error(`Cannot have same column name for both value & grouping column. '${this.#newValueColumnName}'`);return Object.freeze({sourceColumns:this.#sourceColumns,groupColumnName:this.#newGroupColumnName,valueColumnName:this.#newValueColumnName})}}function merge(target,{source:source,matchOnCondition:matchOnCondition,commandBuffer:commandBuffer,emptyTargetRow:emptyTargetRow,emptySourceRow:emptySourceRow}){source=source.execute()[unsafeData];const tgtLen=target.length,srcLen=source.length,result=[],tgtCheckRow=tgtLen>0?JsonModifier.objectProxy(target[0]):JsonModifier.objectProxy(emptyTargetRow),srcCheckRow=srcLen>0?JsonModifier.objectProxy(source[0]):JsonModifier.objectProxy(emptySourceRow);validateDataType(matchOnCondition(tgtCheckRow,srcCheckRow),DataTypes.boolean,"Match On condition in merge has to return a boolean"),commandBuffer.forEach((commands,ctxIndex)=>{commands.forEach(cmd=>{if(cmd.condition){let testResult;0===ctxIndex?testResult=cmd.condition(tgtCheckRow,srcCheckRow):1===ctxIndex?testResult=cmd.condition(srcCheckRow):2===ctxIndex&&(testResult=cmd.condition(tgtCheckRow)),void 0!==testResult&&validateDataType(testResult,DataTypes.boolean,"when condition in merge contexts needs to be a boolean")}})});const matchedSourceFlags=new Uint8Array(srcLen);for(let i=0;i<tgtLen;i++){const tgtRow=target[i];let targetMatched=!1;for(let j=0;j<srcLen;j++){const srcRow=source[j];if(matchOnCondition(tgtRow,srcRow)){if(targetMatched)throw new Error(`Cardinality violation: Multiple source rows matched below target row\nsource row - ${JSON.stringify(srcRow)}\ntarget row - ${JSON.stringify(tgtRow)}\nEnsure source has unique keys for the merge condition.`);targetMatched=!0,matchedSourceFlags[j]=1;const updatedRow=applyCommands(tgtRow,srcRow,commandBuffer[0],emptyTargetRow);null!==updatedRow&&result.push(updatedRow)}}if(!targetMatched){const updatedRow=applyCommands(tgtRow,null,commandBuffer[2],emptyTargetRow);null!==updatedRow&&result.push(updatedRow)}}for(let i=0;i<srcLen;i++)if(0===matchedSourceFlags[i]){const updatedRow=applyCommands(null,source[i],commandBuffer[1],emptyTargetRow);null!==updatedRow&&result.push(updatedRow)}return result}function applyCommands(tRow,sRow,commands,emptyTargetRow){let resultRow=tRow?{...tRow}:{...emptyTargetRow};const len=commands.length;let commandApplied=!1;for(let i=0;i<len;i++){const cmd=commands[i];if(cmd.condition){let conditionMet=!1;try{null!==tRow&&null!==sRow?conditionMet=cmd.condition(tRow,sRow):null===sRow?conditionMet=cmd.condition(tRow):null===tRow&&(conditionMet=cmd.condition(sRow))}catch(e){throw new Error(`when() condition validation failed: \n${e.message}.\nRow - ${JSON.stringify({target:tRow,source:sRow})}\nCheck your condition syntax and ensure accessed properties exist.`)}if(!conditionMet)continue}if(commandApplied=!0,"delete"===cmd.type)return null;if(cmd.checkTargetColumn){let value;"function"==typeof cmd.value?null!==tRow&&null!==sRow?value=cmd.value(tRow,sRow):null===sRow?value=cmd.value(tRow):null===tRow&&(value=cmd.value(sRow)):value=sRow[cmd.value],resultRow[cmd.targetColumn]=value}else sRow&&(resultRow={...resultRow,...sRow})}return commandApplied?resultRow:tRow}
/**
 * This class generates the configuration object for Merging.
 * Use for upsert like operation where the target is modified based on a incoming change data (source).
 * - Call static method source() with source ObjectArray instance & match condition for creating a instance of this class.
 * - Then chain the presentInBoth(), presentInSource(), presentInTarget() methods to set context which is true for a target row.
 * - Then after a context function chain when(), resetWhenCondition(), insert(), update(), delete() to set the
 * operation which needs to be done for target row or any subordinate condition for any operation to take place.
 * Subordinate condition needs to be reset manually if required.
 * @important EXECUTION BEHAVIOR:
 * - All when() conditions are evaluated against ORIGINAL row values, not intermediate changes
 * - Commands execute in the order they are chained
 * - If multiple commands update the same column, the LAST one wins
 * - Example: .when(x).update("col", val1).when(y).update("col", val2) → col gets val2 if both conditions true
 */class MergeGenerator{#source;#matchOnCondition;#commandBuffer;#matchConditionIndex;#whenCondition;#sourceColumns;constructor(passedKey){if(passedKey!==privateConstructorKey)throw new Error("Cannot initialize MergeGenerator using 'new'. Call static method source() instead.");this.#source=null,this.#sourceColumns=null,this.#matchOnCondition=null,this.#commandBuffer=[[],[],[]],this.#matchConditionIndex=null,this.#whenCondition=null}
/**
     * creates MergeGenerator instance, sets the source object & condition on which target and source rows should match
     * @param {ObjectArray} src
     * @param {function} matchOnCondition Signature: (targetRow, sourceRow) => boolean
     * @returns {MergeGenerator}
     */static source(src,matchOnCondition){if(!(src instanceof ObjectArray))throw new Error("Source must instance of ObjectArray");validateDataType(matchOnCondition,DataTypes.function,"Match On condition for merge needs to be a function");const tmpObj=new MergeGenerator(privateConstructorKey);return tmpObj.#source=src,tmpObj.#sourceColumns=src.columns,tmpObj.#matchOnCondition=matchOnCondition,tmpObj}
/**
     * check for when row is present in both target & source
     * @returns {MergeGenerator}
     */presentInBoth(){return this.#matchConditionIndex=0,this.#whenCondition=null,this}
/**
     * check for when row is present in source only
     * @returns {MergeGenerator}
     */presentInSource(){return this.#matchConditionIndex=1,this.#whenCondition=null,this}
/**
     * check for when row is present in target only
     * @returns {MergeGenerator}
     */presentInTarget(){return this.#matchConditionIndex=2,this.#whenCondition=null,this}
/**
     * set subordinate condition after context for is for is set declared using presentInBoth/Source/Target.
     * Cannot call without declaring the context first.
     * @param {function} condition
     * @returns {MergeGenerator}
     * @note the function takes arguments based on the context.
     * no error will be thrown in case of wrong NUMBER or ORDER of arguments provided.
     * just logically output will be wrong.
     * - accepts both target & source rows when presentInBoth. target argument first then source.
     * - accepts only target row when presentInTarget.
     * - accepts only source row when presentInSource.
     */when(condition){if(null===this.#matchConditionIndex)throw new Error("Must call presentInBoth/Source/Target before calling for subordinate conditions.");return validateDataType(condition,DataTypes.function,"When condition in merge contexts needs to be a function"),this.#whenCondition=condition,this}
/**
     * reset subordinate condition if it was set using when().
     * Cannot call without declaring the context or any prior subordinate condition first.
     * @returns {MergeGenerator}
     */resetWhenCondition(){if(null===this.#matchConditionIndex)throw new Error("Must call presentInBoth/Source/Target before calling for subordinate conditions.");if(null===this.#whenCondition)throw new Error("Subordinate when condition is not set yet.");return this.#whenCondition=null,this}#validateArguments(targetColumn,unresolvedValue){if(void 0!==targetColumn)return validateDataType(targetColumn,DataTypes.string,"Target column name should be a string."),"string"==typeof unresolvedValue?validateColumnPresence(this.#sourceColumns,unresolvedValue,"Source table does not have the provided column. For Literal strings pass function returning it."):validateDataType(unresolvedValue,DataTypes.function,"Can pass only source table column name or function to compute the value."),!0;if(void 0===targetColumn&&void 0!==unresolvedValue)throw new Error("If target column in merge is undefined then leave unresolvedValue as undefined to allow operation on all columns.");return!1}#addCommand(type,checkTargetColumn,targetColumn,value,condition){if(null===this.#matchConditionIndex)throw new Error("Must call presentInBoth/Source/Target before adding operations.");return this.#commandBuffer[this.#matchConditionIndex].push({type:type,checkTargetColumn:checkTargetColumn,targetColumn:targetColumn??null,value:value??null,condition:condition}),this}
/**
     * insert a complete row or only some rows or a function which resolves to set the target column.
     * @param {string|undefined} targetColumn
     * @param {string|function|undefined} unresolvedValue
     * @returns {MergeGenerator}
     *
     * @example
     * - insert() - sets whole row
     * - insert(tgtCol, srcCol) - sets source column to target column
     * - insert(tgtCol, fn) - sets target column to whatever the fn resolves to.
     * @note the function takes arguments based on the context.
     * no error will be thrown in case of wrong NUMBER or ORDER of arguments provided.
     * just logically output will be wrong.
     * - accepts both target & source rows when presentInBoth. target argument first then source.
     * - accepts only target row when presentInTarget.
     * - accepts only source row when presentInSource.
     */insert(targetColumn,unresolvedValue){if(0===this.#matchConditionIndex)throw new Error("insert() makes no sense in presentInBoth context(data is present in both source & target).\nUse update() to make changes or delete() to remove rows.");if(2===this.#matchConditionIndex)throw new Error("insert() makes no sense in presentInTarget context(no source row available to insert)\nUse update(targetColumn, function) for computed values or delete() to remove rows.");const checkTargetColumn=this.#validateArguments(targetColumn,unresolvedValue);return this.#addCommand("insert",checkTargetColumn,targetColumn,unresolvedValue,this.#whenCondition)}
/**
     * update a complete row or only some rows or a function which resolves to set the target column.
     * @param {string|undefined} targetColumn
     * @param {string|function|undefined} unresolvedValue
     * @returns {MergeGenerator}
     *
     * @example
     * - update() - sets whole row
     * - update(tgtCol, srcCol) - sets source column to target column
     * - update(tgtCol, fn) - sets target column to whatever the fn resolves to.
     * @note the function takes arguments based on the context.
     * no error will be thrown in case of wrong NUMBER or ORDER of arguments provided.
     * just logically output will be wrong.
     * - accepts both target & source rows when presentInBoth. target argument first then source.
     * - accepts only target row when presentInTarget.
     * - accepts only source row when presentInSource.
     */update(targetColumn,unresolvedValue){if(1===this.#matchConditionIndex)throw new Error("update() makes no sense in presentInSource context(no target row available to copy to).\nSource rows don't exist in target yet - use insert() to add them.");if(void 0===targetColumn&&void 0===unresolvedValue&&2===this.#matchConditionIndex)throw new Error("update() without column arguments has no effect in presentInTarget context(no source row available to copy from).\nUse update(targetColumn, function) for computed values or delete() to remove rows.");if(void 0!==targetColumn&&"string"==typeof unresolvedValue&&2===this.#matchConditionIndex)throw new Error("update(tgtCol, srcCol) makes no sense in presentInTarget context(no source row available to copy from).\nUse update(targetColumn, function) for computed values or delete() to remove rows.");const checkTargetColumn=this.#validateArguments(targetColumn,unresolvedValue);return this.#addCommand("update",checkTargetColumn,targetColumn,unresolvedValue,this.#whenCondition)}
/**
     * deletes the row
     * @returns {MergeGenerator}
     */delete(){if(1===this.#matchConditionIndex)throw new Error("delete() makes no sense in presentInSource context(no target row available to delete).\nSource rows don't exist in target yet - nothing to delete.");return this.#addCommand("delete",!1,null,null,this.#whenCondition)}
/**
     * make source, match condition & commands immutable & return
     * @returns immutable mapping configuration
     */build(){let anyCommandSet=!1;if(this.#commandBuffer.forEach(commandArray=>{commandArray.length>0&&(anyCommandSet=!0),commandArray.forEach(cmd=>Object.freeze(cmd)),Object.freeze(commandArray)}),!anyCommandSet)throw new Error("No commands are set. Use presentInBoth/Source/Target function & set some insert/update/delete commands.");return Object.freeze({source:this.#source,sourceColumns:this.#sourceColumns,matchOnCondition:this.#matchOnCondition,commandBuffer:Object.freeze(this.#commandBuffer)})}}function pivot(arr,{pivotConfig:pivotConfig,columnsTillHere:columnsTillHere}){const{pivotCol:pivotCol,valuesCol:valuesCol,fillMissing:fillMissing}=pivotConfig,groupCols=columnsTillHere.filter(col=>!valuesCol.includes(col)&&col!==pivotCol),groupMap=new Map,pivotValuesSet=new Set;for(const row of arr){const key=groupCols.map(col=>row[col]).join("");let groupRow=groupMap.get(key);if(void 0===groupRow){groupRow={};for(const col of groupCols)groupRow[col]=row[col];groupMap.set(key,groupRow)}const pivotValue=row[pivotCol];pivotValuesSet.add(pivotValue);for(const vc of valuesCol){const colName=`${pivotValue}_${vc}`;if(groupRow.hasOwnProperty(colName))throw new Error(`ROW + PIVOT column '${key}' group is present more than once in data.\nUse aggregation or deduplication to resolve them before pivoting.`);groupRow[colName]=row[vc]}}const pivotColumns=Array.from(pivotValuesSet).flatMap(pv=>valuesCol.map(vc=>`${pv}_${vc}`)),groupRows=Array.from(groupMap.values());for(const row of groupRows)for(const colName of pivotColumns)row.hasOwnProperty(colName)||(row[colName]=fillMissing);return{resultData:groupRows,resultColumns:[...groupCols,...pivotColumns]}}
/**
 * This class generates the configuration object for Pivoting.
 * - Call static method pivotOn() with a column name to pivot by for creating a instance of this class.
 * - Then mandatory chain values() method for setting the value columns.
 * - Then OPTIONALLY chain fillMissing() method to put custom missing values (default is null).
 *
 *  This works for 1 pivot column at a time. For multiple pivot columns chain the main pivot function from ObjectArray.
 */class PivotGenerator{#pivotCol;#values;#fillMissing;constructor(passedKey){if(passedKey!==privateConstructorKey)throw new Error("Cannot initialize PivotGenerator using 'new'. Call static method pivotOn() instead.");this.#pivotCol=null,this.#values=[],this.#fillMissing=null}
/**
     * create pivot & set the pivoting columns of pivot
     * @param {string} column
     * @returns {PivotGenerator}
     */static pivotOn(column){validateDataType(column,DataTypes.string);const obj=new PivotGenerator(privateConstructorKey);return obj.#pivotCol=column,obj}
/**
     * to set the value columns which are to be used for gathering the values
     * @param  {...string} columns
     * @returns {PivotGenerator}
     */values(...columns){if(columns.length<=0)throw new Error("No column passed for values");return columns.forEach(col=>validateDataType(col,DataTypes.string)),this.#values=Object.freeze(columns),this}
/**
     * OPTIONALLY call this to set custom missing value
     * @param {*} value
     * @returns {PivotGenerator}
     */fillMissing(value){return this.#fillMissing=value,this}
/**
     * make object immutable & return (pivot column, values column, [optionally] fill missing value)
     * @returns immutable pivoting configuration
     */build(){if(this.#values.length<=0)throw new Error("No values column set");return Object.freeze({pivotCol:this.#pivotCol,valuesCol:this.#values,fillMissing:this.#fillMissing})}}function sort(arr,{comparisonLogics:comparisonLogics}){const __sortCache__=Symbol("sortCache");return arr.forEach(obj=>{obj[__sortCache__]=comparisonLogics.map(({column:column,transformationFunction:transformationFunction})=>transformationFunction(obj[column]))}),arr.sort((a,b)=>{const aVals=a[__sortCache__],bVals=b[__sortCache__],len=comparisonLogics.length;for(let i=0;i<len;i++){const{dir:dir}=comparisonLogics[i],aVal=aVals[i],bVal=bVals[i];if(null!=aVal||null!=bVal){if(null==aVal)return-dir;if(null==bVal)return dir;if(typeof aVal!=typeof bVal){const comparison=String(aVal).localeCompare(String(bVal));if(0!==comparison)return dir*comparison;continue}if("string"==typeof aVal){const comparison=aVal.localeCompare(bVal);if(0!==comparison)return dir*comparison}else if("number"==typeof aVal){if(isNaN(aVal)&&isNaN(bVal))continue;if(isNaN(aVal))return-dir;if(isNaN(bVal))return dir;if(aVal<bVal)return-dir;if(aVal>bVal)return dir}else{if(aVal<bVal)return-dir;if(aVal>bVal)return dir}}}return 0}),arr.forEach(obj=>delete obj[__sortCache__]),arr}
/**
 * This class generates the configuration object for Sorting.
 * Then chain the asc() & desc() methods to create what sorting order is requried.
 * asc() & desc() both accepts 2 arguments the column name & an optional temprary transformation function on which the sorting happens.
 *
 * Like if a column has string data & you need to sort it by it's length
 * but don't want to store the length in a new column then use the temporary function to achieve it temporarily
 *
 * asc & desc have dynamically generated static verions as well. Example call -
 * SortGenerator.asc(...).desc(...).desc(...)
 */class SortGenerator{#logics;constructor(passedKey){if(passedKey!==privateConstructorKey)throw new Error("Cannot initialize SortGenerator using 'new'. Call static methods asc() & desc() instead.");this.#logics=[]}
/**
     * to sort in ascending order, can send temporary transformation function to be applied before sorting
     * @param {string} column
     * @param {Function} transformationFunction
     * @returns {SortGenerator}
     */static asc(column,transformationFunction=item=>item){return new SortGenerator(privateConstructorKey).asc(column,transformationFunction)}
/**
      * to sort in descending order, can send temporary transformation function to be applied before sorting
      * @param {string} column
      * @param {Function} transformationFunction
      * @returns {SortGenerator}
      */static desc(column,transformationFunction=item=>item){return new SortGenerator(privateConstructorKey).desc(column,transformationFunction)}
/**
     * stacks the configuration objects in logic array for later parsing
     * @param {string} column
     * @param {number} dir
     * @param {Function} transformationFunction
     * @returns {SortGenerator}
     */#customSortLogic(column,dir,transformationFunction){if(validateDataType(column,DataTypes.string),validateDataType(transformationFunction,DataTypes.function),this.#logics.some(item=>item.column===column))throw new Error(`Cannot sort on column ${column} twice.`);return this.#logics.push(Object.freeze({column:column,dir:dir,transformationFunction:transformationFunction})),this}
/**
     * to sort in ascending order, can send temporary transformation function to be applied before sorting
     * @param {string} column
     * @param {Function} transformationFunction
     * @returns {SortGenerator}
     */asc(column,transformationFunction=item=>item){return this.#customSortLogic(column,1,transformationFunction)}
/**
      * to sort in descending order, can send temporary transformation function to be applied before sorting
      * @param {string} column
      * @param {Function} transformationFunction
      * @returns {SortGenerator}
      */desc(column,transformationFunction=item=>item){return this.#customSortLogic(column,-1,transformationFunction)}
/**
     * make logics immutable & return
     * @returns immutable sorting configuration
     */build(){return Object.freeze(this.#logics)}}function checkColumnsMatching(expectedCols,actualCols){if(expectedCols.length!==actualCols.length)throw new Error(`Columns do not match up properly. Extra properties present.\n    expected: ${expectedCols}\n    actual: ${actualCols}`);const sorted1=[...expectedCols].sort(),sorted2=[...actualCols].sort();if(!sorted1.every((val,idx)=>val===sorted2[idx]))throw new Error(`Columns do not match up properly. Column names mismatch.\n    expected: ${expectedCols}\n    actual: ${actualCols}`)}function windowing(arr,{windowConfig:windowConfig,newColumns:newColumns}){const{groupingColumns:groupingColumns,sortingData:sortingData,windowingData:windowingData}=windowConfig,len=arr.length;if(0===len)return[];const colLen=groupingColumns.length,uniques=new Map;for(let i=0;i<len;i++){const item=arr[i];let key="";for(let j=0;j<colLen;j++)key+=(j?"":"")+item[groupingColumns[j]];let group=uniques.get(key);group||(group=[],uniques.set(key,group)),group.push(item)}const groupForTest=JsonModifier.arrayOfObjectsProxy(sort(uniques.get(uniques.keys().next().value),{comparisonLogics:sortingData}),{setProxy:!1});performWindowing(groupForTest,windowingData),checkColumnsMatching(newColumns,Object.keys(groupForTest[0]));const newData=[];for(let value of uniques.values())sort(value,{comparisonLogics:sortingData}),performWindowing(value,windowingData),newData.push(...value);return newData}function performWindowing(arr,windowingData){for(const{type:type,column:column,alias:alias,windowFunction:windowFunction,frame:frame,ignore:ignore}of windowingData)if(0===type)windowFunction(arr);else if(1===type){const aggCol=ignore?arr:arr.map(item=>item[column]),len=arr.length;for(let i=0;i<len;i++)if(frame instanceof RowFrame){const startIndex=Math.max(0,i+frame.start),endIndex=Math.min(len,i+frame.end+1),aggVal=windowFunction(aggCol.slice(startIndex,endIndex));arr[i][alias]=aggVal}}}class RowFrame{constructor(start,end){this.start=start,this.end=end}}class RangeFrame{constructor(column,lower,upper){this.column=column,this.lower=lower,this.upper=upper}}
/**
 * This object packs & exposes - 2 functions & 2 extreme ends of data
 *
 * rows (rows between)
 * range (range between)
 * beginning (unbounded preceding)
 * end (unbounded following)
 */const WindowFrame={rows:(start,end)=>new RowFrame(start,end),range:(columns,start,end)=>new RangeFrame(columns,start,end),beginning:Number.NEGATIVE_INFINITY,end:Number.POSITIVE_INFINITY};
/**
 * This class generates the configuration object for Windowing.
 * partitionBy, orderBy, customNonFrameFunction, customFrameFunction, count, sum, avg, max, min
 * methods have static versions. So, call them with class name & chain them with rest.
 * Also WindowFrame is present, which allows a frame creation similar to rows between & range between.
 *
 * Methods available -
 * partitionBy, orderBy, customNonFrameFunction, customFrameFunction, rowNumber, rank, denseRank, ntile, lead, lag, firstValue,
 * lastValue, nthValue, count, sum, avg, max, min
 */class WindowGenerator{#groupingColumns;#sortingConfig;#windowFunctionArray;#isGroupingSet;#isSortingSet;#isWindowFunctionSet;constructor(passedKey){if(passedKey!==privateConstructorKey)throw new Error("Cannot initialize WindowGenerator using 'new'. Call static methods instead.");this.#groupingColumns=[],this.#sortingConfig=[],this.#windowFunctionArray=[],this.#isGroupingSet=!1,this.#isSortingSet=!1,this.#isWindowFunctionSet=!1}static partitionBy(...columnNames){}static orderBy(sortConfig){}static customNonFrameFunction(alias,windowFunction){}static customFrameFunction(column,alias,windowFunction,frame){}static collectList(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){}static count(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){}static sum(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){}static avg(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){}static max(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){}static min(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){}static{const functionsArray=["partitionBy","orderBy","customNonFrameFunction","customFrameFunction","collectList","count","sum","avg","max","min"];functionsArray.forEach(method=>{WindowGenerator[method]=function(...args){return new WindowGenerator(privateConstructorKey)[method](...args)}})}partitionBy(...columnNames){if(this.#isGroupingSet)throw new Error("Cannot set partition more than once.");if(this.#isSortingSet||this.#isWindowFunctionSet)throw new Error("Cannot set partition after setting order or any window function.");if(columnNames.length<=0)throw new Error("No column names to partition by.");return columnNames.forEach(col=>validateDataType(col,DataTypes.string,`Partitioning column name ${col} is not string.`)),this.#isGroupingSet=!0,this.#groupingColumns=Object.freeze([...new Set(columnNames)]),this}orderBy(sortConfig){if(this.#isSortingSet)throw new Error("Cannot set config for sorting order more than once.");if(this.#isWindowFunctionSet)throw new Error("Cannot set sorting order after setting any window function.");if(!(sortConfig instanceof SortGenerator))throw new Error("Sorting config must be set using SortLogicGenerator.");return this.#isSortingSet=!0,this.#sortingConfig=sortConfig.build(),this}build(){if(!this.#isWindowFunctionSet)throw new Error("No window function is provided.");return Object.freeze({groupingColumns:this.#groupingColumns,sortingData:this.#sortingConfig,windowingData:this.#windowFunctionArray})}customNonFrameFunction(alias,windowFunction){return this.#isWindowFunctionSet=!0,validateDataType(alias,DataTypes.string),validateDataType(windowFunction,DataTypes.function),this.#windowFunctionArray.push(Object.freeze({type:0,alias:alias,windowFunction:windowFunction})),this}customFrameFunction(column,alias,windowFunction,frame){if(this.#isWindowFunctionSet=!0,validateDataType(column,DataTypes.string),validateDataType(alias,DataTypes.string),validateDataType(windowFunction,DataTypes.function),!(frame instanceof RowFrame||frame instanceof RangeFrame))throw new Error("frame must be instance of WindowFrame.");return this.#windowFunctionArray.push(Object.freeze({type:1,column:column,alias:alias,windowFunction:windowFunction,frame:frame})),this}rowNumber(alias="row_number"){if(!this.#isSortingSet)throw new Error("rowNumber window function requires sorted data to work with.");return this.customNonFrameFunction(alias,arr=>{const len=arr.length;let rn=1;for(let i=0;i<len;i++)arr[i][alias]=rn++})}rank(alias="rank"){if(!this.#isSortingSet)throw new Error("rank window function requires sorted data to work with.");const sortingCols=this.#sortingConfig.map(item=>item.column);return this.customNonFrameFunction(alias,arr=>{const len=arr.length;let rn=1,prevKey=null;for(let i=0;i<len;i++){const item=arr[i],currKey=sortingCols.map(col=>item[col]).join("");null!==prevKey&&prevKey!==currKey&&(rn=i+1),item[alias]=rn,prevKey=currKey}})}denseRank(alias="dense_rank"){if(!this.#isSortingSet)throw new Error("denseRank window function requires sorted data to work with.");const sortingCols=this.#sortingConfig.map(item=>item.column);return this.customNonFrameFunction(alias,arr=>{const len=arr.length;let rn=1,prevKey=null;for(let i=0;i<len;i++){const item=arr[i],currKey=sortingCols.map(col=>item[col]).join("");null!==prevKey&&prevKey!==currKey&&rn++,item[alias]=rn,prevKey=currKey}})}ntile(n,alias="ntile"){if(!this.#isSortingSet)throw new Error("ntile window function requires sorted data to work with.");if(validateDataType(n,DataTypes.number),n<1)throw new Error(`Number of buckets for ntile can't be less than 1. Provided ${n}`);return this.customNonFrameFunction(alias,arr=>{const len=arr.length,baseSize=Math.floor(len/n);let extra=len%n,i=0,tile=1;for(;i<len;){const groupSize=baseSize+(extra>0?1:0);for(let j=0;j<groupSize&&i<len;j++,i++)arr[i][alias]=tile;tile++,extra>0&&extra--}})}lead(columnName,offset=1,alias=void 0,defaultValue=null){if(!this.#isSortingSet)throw new Error("lead window function requires sorted data to work with.");return validateDataType(columnName,DataTypes.string),validateDataType(offset,DataTypes.number),alias??=`lead_${offset}_${columnName}`,this.customNonFrameFunction(alias,arr=>{const len=arr.length;for(let i=0;i<len;i++){const leadIndex=i+offset;arr[i][alias]=leadIndex>=len?defaultValue:arr[leadIndex][columnName]}})}lag(columnName,offset=1,alias=void 0,defaultValue=null){if(!this.#isSortingSet)throw new Error("lag window function requires sorted data to work with.");return validateDataType(columnName,DataTypes.string),validateDataType(offset,DataTypes.number),alias??=`lag_${offset}_${columnName}`,this.customNonFrameFunction(alias,arr=>{const len=arr.length;for(let i=0;i<len;i++){const leadIndex=i-offset;arr[i][alias]=leadIndex<0?defaultValue:arr[leadIndex][columnName]}})}firstValue(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){if(!this.#isSortingSet)throw new Error("firstValue window function requires sorted data to work with.");return this.customFrameFunction(columnName,alias??`first_${columnName}`,arr=>arr[0],frame)}lastValue(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){if(!this.#isSortingSet)throw new Error("lastValue window function requires sorted data to work with.");return this.customFrameFunction(columnName,alias??`last_${columnName}`,arr=>arr[arr.length-1],frame)}nthValue(columnName,n,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){if(!this.#isSortingSet)throw new Error("nthValue window function requires sorted data to work with.");if(validateDataType(n,DataTypes.number),n<0)throw new Error(`nth_value follows JS array indexing. 'n' cannot be less than 0. Provided ${n}`);return this.customFrameFunction(columnName,alias??`nth_${columnName}`,arr=>n>arr.length?null:arr[n],frame)}collectList(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){return this.customFrameFunction(columnName,alias??`collectList_${columnName}`,arr=>arr,frame)}count(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){return null==columnName||""===columnName?(alias??="count_all",this.#windowFunctionArray.push(Object.freeze({type:1,column:columnName,alias:alias,windowFunction:arr=>arr.length,frame:frame,ignore:!0})),this):this.customFrameFunction(columnName,alias??`count_${columnName}`,arr=>{const len=arr.length;let count=0;for(let i=0;i<len;i++){const elm=arr[i];null!=elm&&count++}return count},frame)}sum(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){return this.customFrameFunction(columnName,alias??`sum_${columnName}`,arr=>{const len=arr.length;let total=0;for(let i=0;i<len;i++){const elm=arr[i];if(null!=elm&&!Number.isNaN(elm)){if("number"!=typeof elm)throw new Error(`${columnName} has non-numerical data in sum: ${elm}`);total+=elm}}return total},frame)}avg(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){return this.customFrameFunction(columnName,alias??`avg_${columnName}`,arr=>{const len=arr.length;let total=0,lenNumeric=0;for(let i=0;i<len;i++){const elm=arr[i];if(null!=elm&&!Number.isNaN(elm)){if("number"!=typeof elm)throw new Error(`${columnName} has non-numerical data in average: ${elm}`);total+=elm,lenNumeric++}}return lenNumeric>0?total/lenNumeric:null},frame)}max(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){return this.customFrameFunction(columnName,alias??`max_${columnName}`,arr=>{const len=arr.length;let maxVal=null,comparatorFunc=null;for(let i=0;i<len;i++){const elm=arr[i];null==elm||Number.isNaN(elm)||(null!==comparatorFunc?maxVal=comparatorFunc(maxVal,elm):(comparatorFunc="number"==typeof elm||elm instanceof Date?(a,b)=>a>b?a:b:(a,b)=>a.toString().localeCompare(b.toString())>0?a:b,maxVal=elm))}return maxVal},frame)}min(columnName,alias=void 0,frame=WindowFrame.rows(WindowFrame.beginning,WindowFrame.end)){return this.customFrameFunction(columnName,alias??`min_${columnName}`,arr=>{const len=arr.length;let maxVal=null,comparatorFunc=null;for(let i=0;i<len;i++){const elm=arr[i];null==elm||Number.isNaN(elm)||(null!==comparatorFunc?maxVal=comparatorFunc(maxVal,elm):(comparatorFunc="number"==typeof elm||elm instanceof Date?(a,b)=>a<b?a:b:(a,b)=>a.toString().localeCompare(b.toString())<0?a:b,maxVal=elm))}return maxVal},frame)}}
/**
 * returns an array of objects of matched strings & their resolved replacement
 * @param {string[]} list array of strings
 * @param {string} pattern pattern which is to be matched. supports only *
 * @param {string} replace pattern to which to resolve to. supports only $n, where n = chunk number starting at 0
 * @example // examples are from the usecase of this function
 * _.renameRegex("LEFT.*", "$0") // columns with "LEFT." prefix replaced with the part just after "LEFT."
 * _.renameRegex("*__1Qt__*", "$0_$1") // column names having "__1Qt__" is replaced with "__1Qt__" removed & just an underscore between the 2 chunks
 * @returns {string[]}
 */function renameRegexMapper(list,pattern,replace){const numStars=(pattern.match(/\*/g)||[]).length,dollarIndices=(replace.match(/\$(\d+)/g)||[]).map(s=>+s.slice(1)),maxDollar=Math.max(...dollarIndices,-1);if(maxDollar>=numStars)throw new Error(`Replacement references $${maxDollar} but pattern has only ${numStars} *\nRegEx index starts at 0`);const escaped=pattern.replace(/[.+?^${}()|[\]\\]/g,"\\$&"),regex=new RegExp("^"+escaped.replace(/\*/g,"(.+?)")+"$"),renamed=[],unchanged=[];return list.forEach(str=>{const match=str.match(regex);if(match){const newStr=replace.replace(/\$(\d+)/g,(_,n)=>match[+n+1]??"");renamed.push({oldKey:str,newKey:newStr})}else unchanged.push(str)}),{renamed:renamed,unchanged:unchanged}}function validateNoDuplicateColumns(columns){const seen=new Set,duplicates=new Set;for(const col of columns)seen.has(col)?duplicates.add(col):seen.add(col);if(duplicates.size>0)throw new Error(`Duplicate column names detected: ${[...duplicates].join(", ")}`)}
/**
 * returns an array of matched strings
 * @param {string[]} list array of strings
 * @param {string} pattern pattern which is to be matched. supports only *
 * @example // examples are from the usecase of this function
 * _.dropRegex("LEFT.*") // columns with "LEFT." prefix are to be dropped
 * _.dropRegex("*__1Qt__*") // column names having "__1Qt__" are to be dropped
 * @returns {string[]}
 */function regexMatch(list,pattern){const escaped=pattern.replace(/[.+?^${}()|[\]\\]/g,"\\$&"),regex=new RegExp("^"+escaped.replace(/\*/g,"(.+?)")+"$");return list.filter(str=>regex.test(str))}const privateConstructorKey=Symbol("private-constructor-key"),unsafeData=Symbol("unsafe");
/**
 * ObjectArray - A lazy-evaluation data manipulation library using JavaScript objects.
 *
 * Provides a fluent API for transforming arrays of uniform objects.
 * Operations are stacked in a logic plan and only executed when explicitly triggered via
 * execute(), log(), printJSON(), or count().
 */
class ObjectArray{#data;#logicPlan;#columns;constructor(passedKey){if(passedKey!==privateConstructorKey)throw new Error("Cannot initialize ObjectArray using 'new'. Call static method createInstance() or createEmptyInstance() instead.");this.#data=[],this.#logicPlan=[],this.#columns=[]}
/**
     * Checks validity & unformity of the passed array of objects.
     * Creates instance of ObjectArray from it.
     * @param {Object[]} jsonData
     * @returns {ObjectArray}
     */
static createInstance(jsonData){if(!Array.isArray(jsonData))throw new Error("Provided data is not an array.");if(0===jsonData.length)throw new Error("Cannot create ObjectArray instance with empty data. use createEmptyInstance() instead.");if(!jsonData.every(item=>null!==item&&"object"==typeof item&&!Array.isArray(item)))throw new Error("Provided data is not array of objects.");const firstKeys=Object.keys(jsonData[0]);for(const key of firstKeys)validateColumnName(key,`Failed to create ObjectArray instance due to invalid column name '${key}'`);const matchKeys=new Set(firstKeys);if(!jsonData.every(item=>{const keys=Object.keys(item);return keys.length===matchKeys.size&&keys.every(k=>matchKeys.has(k))}))throw new Error("Provided data array does not have uniform objects.");const obj=new ObjectArray(privateConstructorKey);return obj.#columns=firstKeys,obj.#data=structuredClone(jsonData),obj}
/**
     * creates ObjectArray instance with no data in it. just the column names.
     * @param {...string} columnNames
     * @returns {ObjectArray}
     */static createEmptyInstance(...columnNames){if(0===columnNames.length)throw new Error("Cannot create empty ObjectArray instance with no column names.");if(new Set(columnNames).size!==columnNames.length)throw new Error("Cannot create empty ObjectArray instance with duplicate column names.");for(const col of columnNames)validateColumnName(col,`Failed to create empty ObjectArray instance as column name '${col}' is not valid`);const obj=new ObjectArray(privateConstructorKey);return obj.#columns=columnNames,obj}
/**
     * stacks up the operations with latest operation & column names
     * @param {Function} operationName
     * @param {Object} parameter
     * @param {string[]} newColumns
     * @returns {ObjectArray}
     */#internalCreateInstance(operationName,parameter,newColumns){const obj=new ObjectArray(privateConstructorKey);obj.#data=this.#data;const addedLogicPlan={method:operationName,param:parameter};return obj.#logicPlan=[...this.#logicPlan,addedLogicPlan],obj.#columns=newColumns,obj}
/**
    * gets a copy of column names
    * @returns {string[]}
    */
get columns(){return[...this.#columns]}
/**
     * gets the operations to be applied on the data for analysis purpose
     * @returns {string}
     */get logicPlan(){const retVal=this.#logicPlan.map(operation=>{const paramCopy={};for(let key in operation.param)"function"==typeof operation.param[key]?paramCopy[key]=operation.param[key].toString():paramCopy[key]=operation.param[key];return{method:operation.method.name,param:paramCopy}});return JSON.stringify(retVal,null,2)}
/**
     * gets a deep copy of the current state of source data
     * @returns {Object[]}
     */get data(){return structuredClone(this.#data)}
/**
     * gets refernce of the current state of source data
     * @returns {Object[]}
     */get[unsafeData](){return this.#data}
/**
     * non-destructive peek into the count of the data.
     * computes pipeline till here whenever called, does not clear the logic plan.
     *
     * USE WITH CAUTION to avoid unnecessary computations.
     * @returns {number}
     */get count(){return 0===this.#logicPlan.length?this.#data.length:this.#compute().length}#compute(){let workingData=this.data;return this.#logicPlan.forEach(operation=>{workingData=operation.method(workingData,operation.param)}),workingData}
/**
     * executes the current pipeline & clears logic plan.
     * use this to compute the pipeline till here.
     * @returns {ObjectArray}
     */execute(){const resultObject=new ObjectArray(privateConstructorKey);return resultObject.#data=this.#compute(),resultObject.#columns=this.columns,resultObject}
/**
     * logs the ObjectArray data in stringified json format after applying the current logic plan.
     *
     * uses execute() under the hood.
     * @returns {ObjectArray}
     */printJSON(){const resultObject=this.execute();return console.log(JSON.stringify(resultObject.#data,null,2)),resultObject}
/**
     * logs the ObjectArray data after applying the current logic plan.
     * positive limit show first N, negative limit shows last N, (default) 0 shows all.
     *
     * uses execute() under the hood.
     * @param {Number} limit till which the data is logged
     * @returns {ObjectArray}
     */log(limit=0,tableName=void 0){validateDataType(limit,DataTypes.number);const resultObject=this.execute();return void 0!==tableName&&console.log(tableName),limit>0?console.table(resultObject.#data.slice(0,limit),resultObject.#columns):limit<0?console.table(resultObject.#data.slice(limit),resultObject.#columns):console.table(resultObject.#data,resultObject.#columns),resultObject}
/**
     * renames the column name.
     * @param {string} oldKey old column name
     * @param {string} newKey new column name
     * @returns {ObjectArray}
     */
rename(oldKey,newKey){return validateColumnPresence(this.#columns,oldKey),validateNewColumn(this.#columns,newKey),this.#internalCreateInstance(rename,{oldKey:oldKey,newKey:newKey},this.#columns.map(col=>col===oldKey?newKey:col))}
/**
     * renames all the column names which matches the RegEx pattern.
     * @param {string} oldRegex RegEx for old column name. for RegEx only * is allowed
     * @param {string} replacementRegex RegEx for new column name. for RegEx only $n is allowed, where 'n' is chunk number starting from 0
     * @example
     * _.renameRegex("LEFT.*", "$0") // columns with "LEFT." prefix replaced with the part just after "LEFT."
     * _.renameRegex("*__1Qt__*", "$0_$1") // column names having "__1Qt__" is replaced with "__1Qt__" removed & just an underscore between the 2 chunks
     * @returns {ObjectArray}
     */renameRegex(oldRegex,replacementRegex){if(validateDataType(oldRegex,DataTypes.string),""===oldRegex.trim())throw new Error(`Passed regex cannot be empty string oldRegex: ${oldRegex}`);if(validateDataType(replacementRegex,DataTypes.string),""===replacementRegex.trim())throw new Error(`Passed regex cannot be empty string replacementRegex: ${replacementRegex}`);const{renamed:renamed,unchanged:unchanged}=renameRegexMapper(this.#columns,oldRegex,replacementRegex);validateNoDuplicateColumns([...unchanged,...renamed.map(obj=>obj.newKey)]);let tempInstance=this;return renamed.forEach(({oldKey:oldKey,newKey:newKey})=>{tempInstance=tempInstance.#internalCreateInstance(rename,{oldKey:oldKey,newKey:newKey},tempInstance.#columns.map(col=>col===oldKey?newKey:col))}),tempInstance}
/**
     * Renames all columns by applying a transformation function to each column name.
     * @param {function(string): string} renameFn - Function that takes a column name and returns the new name
     * @throws {Error} If renameFn is not a function, returns non-string values, returns empty strings, or creates duplicate column names
     * @example
     * _.renameWith(col => col.toLowerCase()) // converts all column names to lowercase
     * _.renameWith(col => col.replace(/_/g, "-")) // replaces underscores with hyphens
     * _.renameWith(col => col.trim()) // trims whitespace from all column names
     * _.renameWith(col => `prefix_${col}`) // adds prefix to all columns
     * @returns {ObjectArray}
     */renameAll(renameFn){validateDataType(renameFn,DataTypes.function);const newColumns=this.#columns.map(col=>{const newKey=renameFn(col);if(validateDataType(newKey,DataTypes.string),""===newKey.trim())throw new Error(`New column name became empty string for ${col}`);return{oldKey:col,newKey:newKey}});validateNoDuplicateColumns(newColumns.map(c=>c.newKey));let tempInstance=this;return newColumns.forEach(({oldKey:oldKey,newKey:newKey})=>{tempInstance=tempInstance.#internalCreateInstance(rename,{oldKey:oldKey,newKey:newKey},tempInstance.#columns.map(col=>col===oldKey?newKey:col))}),tempInstance}
/**
     * filters, keeping only the rows satisfying customFilter function.
     * @param {function} customFilter
     * @returns {ObjectArray}
     */filter(customFilter){return validateDataType(customFilter,DataTypes.function),this.#internalCreateInstance(filter,{customFilter:customFilter},this.columns)}
/**
     * applies simple transformation functions on pre-existing columns.
     * like type casting, string manipulation, date-time conversions, conditionally transforming the column based on other columns, etc.
     * @param {string} columnName
     * @param {function} transformationFunction
     * @returns {ObjectArray}
     */updateColumn(columnName,transformationFunction){return validateColumnPresence(this.#columns,columnName),this.#internalCreateInstance(updateColumn,{columnName:columnName,transformationFunction:transformationFunction},this.columns)}
/**
     * creates new columns using simple transformation functions on pre-existing columns. like type concatenation, etc.
     * @param {string} columnName
     * @param {function} transformationFunction
     * @returns {ObjectArray}
     */addColumn(columnName,transformationFunction){validateNewColumn(this.#columns,columnName);const newcols=this.columns;return newcols.push(columnName),this.#internalCreateInstance(addColumn,{columnName:columnName,transformationFunction:transformationFunction},newcols)}
/**
     * select specific columns as per provided column names in spread operator syntax
     * @param  {...string} columnNames
     * @returns {ObjectArray}
     */select(...columnNames){return 0===columnNames.length?this:((columnNames=[...new Set(columnNames)]).forEach(columnName=>validateColumnPresence(this.#columns,columnName)),this.#internalCreateInstance(select,{columnNames:columnNames,currentColumns:this.#columns},columnNames))}
/**
     * select specific columns as per provided RegEx
     * @param  {string} regex RegEx for column selection. for RegEx only * is allowed
     * @example
     * _.selectRegex("LEFT.*") // columns with "LEFT." prefix are to be selected
     * _.selectRegex("*__1Qt__*") // column names having "__1Qt__" are to be selected
     * @returns {ObjectArray}
     */selectRegex(regex){if(validateDataType(regex,DataTypes.string),""===regex.trim())throw new Error("Passed regex cannot be empty string");const columnNames=regexMatch(this.#columns,regex);return this.#internalCreateInstance(select,{columnNames:columnNames,currentColumns:this.#columns},columnNames)}
/**
     * deletes the columns provided as spread operator syntax
     * @param  {...string} columnNames
     * @returns {ObjectArray}
     */drop(...columnNames){if(columnNames.length<=0)throw new Error("No column names to drop.");return(columnNames=[...new Set(columnNames)]).forEach(columnName=>validateColumnPresence(this.#columns,columnName)),this.#internalCreateInstance(drop,{columnNames:columnNames},this.#columns.filter(col=>!columnNames.includes(col)))}
/**
     * deletes the columns provided as RegEx
     * @param  {string} regex RegEx for column selection. for RegEx only * is allowed
     * @example
     * _.dropRegex("LEFT.*") // columns with "LEFT." prefix are to be dropped
     * _.dropRegex("*__1Qt__*") // column names having "__1Qt__" are to be dropped
     * @returns {ObjectArray}
     */dropRegex(regex){if(validateDataType(regex,DataTypes.string),""===regex.trim())throw new Error("Passed regex cannot be empty string");const columnNames=regexMatch(this.#columns,regex);return this.#internalCreateInstance(drop,{columnNames:columnNames},this.#columns.filter(col=>!columnNames.includes(col)))}
/**
     * copies & passes forward the selected part of the data only
     * @param {number} limit number of rows that need to be copied
     * @param {number} offset number of rows that need to be skipped
     * @returns {ObjectArray}
     */take(limit,offset=0){if(validateDataType(limit,DataTypes.number),validateDataType(offset,DataTypes.number),limit<0)throw new Error("limit cannot be negative.");if(offset<0||offset>=this.length)throw new Error("offset cannot be negative or more than data count.");return this.#internalCreateInstance(take,{limit:limit,offset:offset},this.columns)}
/**
     * accepts SortGenerator instance.
     * need to call correct sorting order method.
     * need to mention the column name correctly.
     * [OPTIONALLY] can send a temporary transformation function to sort without storing them for long term.
     * @param {SortGenerator} comparisonLogics
     * @returns {ObjectArray}
     */sort(comparisonLogics){if(!(comparisonLogics instanceof SortGenerator))throw new Error("Configuration must be an instance of SortGenerator.");return(comparisonLogics=comparisonLogics.build()).forEach(logic=>validateColumnPresence(this.#columns,logic.column,"Column not found in data for sorting")),this.#internalCreateInstance(sort,{comparisonLogics:comparisonLogics},this.columns)}
/**
     * performs an inner join between "this" & "other" ObjectArray instances.
     * prefixes ONLY duplicate column names from both tables with their source ("LEFT." & "RIGHT.")
     * @param {ObjectArray} other
     * @param {Function} joinCondition function follows an order of accepting tables. left is always left table & right is always right table.
     * @exampleJoinFunction (a, b) => a.productid === b.product_id; a is left table & b is right table
     * @returns {ObjectArray}
     */
innerJoin(other,joinCondition){if(!(other instanceof ObjectArray))throw new Error("Need an ObjectArray instance to perform join.");validateDataType(joinCondition,DataTypes.function);const{duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping,allColumns:allColumns}=getJoinColumns(this.#columns,other.#columns);return this.#internalCreateInstance(innerJoin,{right:other,joinCondition:joinCondition,duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping},allColumns)}
/**
     * performs a left join between "this" & "other" ObjectArray instances
     * prefixes ONLY duplicate column names from both tables with their source ("LEFT." & "RIGHT.")
     * @param {ObjectArray} other
     * @param {Function} joinCondition function follows an order of accepting tables. left is always left table & right is always right table.
     * @exampleJoinFunction (a, b) => a.productid === b.product_id; a is left table & b is right table
     * @returns {ObjectArray}
     */leftJoin(other,joinCondition){if(!(other instanceof ObjectArray))throw new Error("Need an ObjectArray instance to perform join.");validateDataType(joinCondition,DataTypes.function);const{duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping,allColumns:allColumns}=getJoinColumns(this.#columns,other.#columns);return this.#internalCreateInstance(leftJoin,{right:other,joinCondition:joinCondition,duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping},allColumns)}
/**
     * performs a right join between "this" & "other" ObjectArray instances
     * prefixes ONLY duplicate column names from both tables with their source ("LEFT." & "RIGHT.")
     * @param {ObjectArray} other
     * @param {Function} joinCondition function follows an order of accepting tables. left is always left table & right is always right table.
     * @exampleJoinFunction (a, b) => a.productid === b.product_id; a is left table & b is right table
     * @returns {ObjectArray}
     */rightJoin(other,joinCondition){if(!(other instanceof ObjectArray))throw new Error("Need an ObjectArray instance to perform join.");validateDataType(joinCondition,DataTypes.function);const{duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping,allColumns:allColumns}=getJoinColumns(this.#columns,other.#columns);return this.#internalCreateInstance(rightJoin,{right:other,joinCondition:joinCondition,duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping},allColumns)}
/**
     * performs a left anti join between "this" & "other" ObjectArray instances
     * returns rows from left table which have no match in right table
     * @param {ObjectArray} other
     * @param {Function} joinCondition function follows an order of accepting tables. left is always left table & right is always right table.
     * @exampleJoinFunction (a, b) => a.productid === b.product_id; a is left table & b is right table
     * @returns {ObjectArray}
     */leftAntiJoin(other,joinCondition){if(!(other instanceof ObjectArray))throw new Error("Need an ObjectArray instance to perform join.");return validateDataType(joinCondition,DataTypes.function),this.#internalCreateInstance(leftAnti,{right:other,joinCondition:joinCondition},this.columns)}
/**
     * performs a right anti join between "this" & "other" ObjectArray instances
     * returns rows from right table which have no match in left table
     * @param {ObjectArray} other
     * @param {Function} joinCondition function follows an order of accepting tables. left is always left table & right is always right table.
     * @exampleJoinFunction (a, b) => a.productid === b.product_id; a is left table & b is right table
     * @returns {ObjectArray}
     */rightAntiJoin(other,joinCondition){if(!(other instanceof ObjectArray))throw new Error("Need an ObjectArray instance to perform join.");return validateDataType(joinCondition,DataTypes.function),this.#internalCreateInstance(rightAnti,{right:other,joinCondition:joinCondition},other.columns)}
/**
     * does a vertical merge on the 2 ObjectArray instances. does not remove the duplicate rows.
     * @param {ObjectArray} other
     * @returns {ObjectArray}
     */unionAll(other){if(!(other instanceof ObjectArray))throw new Error("Need an ObjectArray instance to perform join.");return this.#columns.forEach(col=>validateColumnPresence(other.#columns,col,"The column names do not match for the provided table in unionAll.")),this.#internalCreateInstance(unionAll,{right:other},this.columns)}
/**
     * performs a full anti join between "this" & "other" ObjectArray instances
     * prefixes ONLY duplicate column names from both tables with their source ("LEFT." & "RIGHT.")
     * @param {ObjectArray} other
     * @param {Function} joinCondition function follows an order of accepting tables. left is always left table & right is always right table.
     * @exampleJoinFunction (a, b) => a.productid === b.product_id; a is left table & b is right table
     * @returns {ObjectArray}
     */fullAntiJoin(other,joinCondition){if(!(other instanceof ObjectArray))throw new Error("Need an ObjectArray instance to perform join.");validateDataType(joinCondition,DataTypes.function);const{duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping,allColumns:allColumns}=getJoinColumns(this.#columns,other.#columns);return this.#internalCreateInstance(fullAnti,{right:other,joinCondition:joinCondition,duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping},allColumns)}
/**
     * performs a full join between "this" & "other" ObjectArray instances
     * prefixes ONLY duplicate column names from both tables with their source ("LEFT." & "RIGHT.")
     * @param {ObjectArray} other
     * @param {Function} joinCondition function follows an order of accepting tables. left is always left table & right is always right table.
     * @exampleJoinFunction (a, b) => a.productid === b.product_id; a is left table & b is right table
     * @returns {ObjectArray}
     */fullJoin(other,joinCondition){if(!(other instanceof ObjectArray))throw new Error("Need an ObjectArray instance to perform join.");validateDataType(joinCondition,DataTypes.function);const{duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping,allColumns:allColumns}=getJoinColumns(this.#columns,other.#columns);return this.#internalCreateInstance(full,{right:other,joinCondition:joinCondition,duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping},allColumns)}
/**
     * performs a cross join between "this" & "other" ObjectArray instances
     * prefixes ONLY duplicate column names from both tables with their source ("LEFT." & "RIGHT.")
     * @param {ObjectArray} other
     * @returns {ObjectArray}
     */crossJoin(other){if(!(other instanceof ObjectArray))throw new Error("Need an ObjectArray instance to perform join.");const{duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping,allColumns:allColumns}=getJoinColumns(this.#columns,other.#columns);return this.#internalCreateInstance(innerJoin,{right:other,duplicateColumnFound:duplicateColumnFound,leftMapping:leftMapping,rightMapping:rightMapping,joinCondition:()=>!0},allColumns)}
/**
     * performs a left semi join between "this" & "other" ObjectArray instances
     * returns rows from right table which have a match in left table
     * @param {ObjectArray} other
     * @param {Function} joinCondition function follows an order of accepting tables. left is always left table & right is always right table.
     * @exampleJoinFunction (a, b) => a.productid === b.product_id; a is left table & b is right table
     * @returns {ObjectArray}
     */leftSemiJoin(other,joinCondition){if(!(other instanceof ObjectArray))throw new Error("Need an ObjectArray instance to perform join.");return validateDataType(joinCondition,DataTypes.function),this.#internalCreateInstance(leftSemi,{right:other,joinCondition:joinCondition},this.columns)}
/**
     * performs a right semi join between "this" & "other" ObjectArray instances
     * returns rows from right table which have no match in left table
     * @param {ObjectArray} other
     * @param {Function} joinCondition function follows an order of accepting tables. left is always left table & right is always right table.
     * @exampleJoinFunction (a, b) => a.productid === b.product_id; a is left table & b is right table
     * @returns {ObjectArray}
     */rightSemiJoin(other,joinCondition){if(!(other instanceof ObjectArray))throw new Error("Need an ObjectArray instance to perform join.");return validateDataType(joinCondition,DataTypes.function),this.#internalCreateInstance(rightSemi,{right:other,joinCondition:joinCondition},other.columns)}
/**
     * explodes a column of the data into multiple rows.
     * designed to work with anything iterable & has length data member.
     * so works on both strings & arrays.
     * use with absolute certainity or after modifying all rows with updateColumn()
     * otherwise face unexpected results.
     * @param {string} columnName name of column which is to exploded
     * @returns {ObjectArray}
     */explode(columnName){return validateColumnPresence(this.#columns,columnName),this.#internalCreateInstance(explode,{columnName:columnName},this.columns)}
/**
     * append specified source columns to target columns.
     * @param {AppendGenerator} appendRelations
     * @returns {ObjectArray}
     */append(appendRelations){if(!(appendRelations instanceof AppendGenerator))throw new Error("Configuration must be an instance of AppendGenerator.");return(appendRelations=appendRelations.build()).relations.forEach(({tgt:tgt})=>validateColumnPresence(this.#columns,tgt,"Column not found in target data for mapping")),this.#internalCreateInstance(append,{appendRelations:appendRelations,currentColumns:this.#columns},this.columns)}
/**
     * de-duplicates the data as per provided column names.
     * OPTIONALLY can take a resolve function to determine which one of the duplicates to keep.
     * @param  {DeduplicateGenerator} deduplicationConfig
     * @returns {ObjectArray}
     */deduplicate(deduplicationConfig){if(!(deduplicationConfig instanceof DeduplicateGenerator))throw new Error("Configuration must be an instance of DeduplicateGenerator.");return(deduplicationConfig=deduplicationConfig.build()).columns.forEach(col=>validateColumnPresence(this.#columns,col,"Column not found in deduplication data for deduplicating")),this.#internalCreateInstance(deduplicate,{deduplicationConfig:deduplicationConfig},this.columns)}
/**
     * group by function similar to normal SQL
     * @param {GroupByGenerator} groupingConfig
     * @returns {ObjectArray}
     */groupBy(groupingConfig){if(!(groupingConfig instanceof GroupByGenerator))throw new Error("Configuration must be an instance of GroupByGenerator.");groupingConfig=groupingConfig.build();const{groupingColumns:groupingColumns,logics:logics}=groupingConfig,newColumns=[];return groupingColumns.forEach(col=>{validateColumnPresence(this.#columns,col,"Grouping column not found in grouping data"),newColumns.push(col)}),logics.forEach(({column:column,alias:alias,ignore:ignore})=>{ignore||validateColumnPresence(this.#columns,column,"Aggregating column not found in grouping data"),validateNewColumn(this.#columns,alias,"Invalid alias for aggregating column"),newColumns.push(alias)}),this.#internalCreateInstance(groupBy,{groupingConfig:groupingConfig},newColumns)}
/**
     * NOTE / TODO:
     * - range between is not implemented
     * - actual function is implemented but not very optimal due to several copies & stuff inside hotloop
     * - also there could be some hidden bugs, check for it as well
     *
     * window function similar to normal SQL, with some added quirks.
     * - row & range frames are independent for each function
     * - several functions can be stacked in a functional manner
     * @param {WindowGenerator} windowConfig
     * @returns {ObjectArray}
     */window(windowConfig){if(!(windowConfig instanceof WindowGenerator))throw new Error("Configuration must be an instance of WindowGenerator.");const newColumns=this.columns;windowConfig=windowConfig.build();const{groupingColumns:groupingColumns,sortingData:sortingData,windowingData:windowingData}=windowConfig;return groupingColumns.forEach(col=>validateColumnPresence(this.#columns,col,"Wrong column provided for pratition by in WindowGenerator")),sortingData.forEach(logic=>validateColumnPresence(this.#columns,logic.column,"Column not found in data for sorting in WindowGenerator")),windowingData.forEach(wid=>{validateNewColumn(this.#columns,wid.alias),validateDataType(wid.windowFunction,DataTypes.function),1!==wid.type||wid.ignore||validateColumnPresence(this.#columns,wid.column),newColumns.push(wid.alias)}),this.#internalCreateInstance(windowing,{windowConfig:windowConfig,newColumns:newColumns},newColumns)}
/**
     * NOTE: Pivoting requries the current state of the table data, so it executes the logic plan before proceeding with it's own operation.
     * This is the only operation which performs eager evaluation instead of lazy like the others. Use with CAUTION.
     *
     * Rotates the data from long to wide format, converting unqiue values from pivot column into multiple columns.
     * Acts similar to pivot function in other tools.
     * The only caveat is grouping/deduplication based on non-value columns is not handled by pivot.
     * Do it prior to this step using dedicated groupby or deduplicate function.
     * @param {PivotGenerator} pivotConfig
     * @returns {ObjectArray}
     */pivot(pivotConfig){const dataTillHere=this.#compute(),columnsTillHere=this.columns;if(!(pivotConfig instanceof PivotGenerator))throw new Error("Configuration must be an instance of PivotGenerator.");pivotConfig=pivotConfig.build();const{pivotCol:pivotCol,valuesCol:valuesCol}=pivotConfig;validateColumnPresence(columnsTillHere,pivotCol,"Pivot column is not present in data"),valuesCol.forEach(col=>validateColumnPresence(columnsTillHere,col,`Value column ${col} is not present in data`));const{resultData:resultData,resultColumns:resultColumns}=pivot(dataTillHere,{pivotConfig:pivotConfig,columnsTillHere:columnsTillHere}),resultObject=new ObjectArray(privateConstructorKey);return resultObject.#data=resultData,resultObject.#columns=resultColumns,resultObject}
/**
     * Unpivots or melts the mentioned table columns. Make wide tables tall.
     * Converts the mentioned column names to a new column &
     * the values of those columns to an adjacent column.
     * @param {MeltGenerator} meltConfig
     * @returns {ObjectArray}
     */melt(meltConfig){if(!(meltConfig instanceof MeltGenerator))throw new Error("Configuration must be an instance of MeltGenerator.");meltConfig=meltConfig.build();const{sourceColumns:sourceColumns,groupColumnName:groupColumnName,valueColumnName:valueColumnName}=meltConfig;sourceColumns.forEach(col=>validateColumnPresence(this.#columns,col,"Source column for melt is not present in data")),validateNewColumn(this.#columns,groupColumnName,"Column name provided for melt columns is already present in data"),validateNewColumn(this.#columns,valueColumnName,"Column name provided for melt values is already present in data");const restColumns=this.#columns.filter(col=>!sourceColumns.includes(col));return this.#internalCreateInstance(melt,{meltConfig:meltConfig,restColumns:restColumns},[...restColumns,groupColumnName,valueColumnName])}
/**
     * Merges data from another ObjectArray into this one based on matching conditions.
     * Similar to SQL MERGE statement - supports INSERT, UPDATE, and DELETE operations
     * when rows match or don't match between source and target.
     * @param {MergeGenerator} mergeConfig
     * @returns {ObjectArray}
     */merge(mergeConfig){if(!(mergeConfig instanceof MergeGenerator))throw new Error("Configuration must be an instance of MergeGenerator.");const{source:source,sourceColumns:sourceColumns,matchOnCondition:matchOnCondition,commandBuffer:commandBuffer}=mergeConfig.build(),targetColumns=this.columns;commandBuffer.forEach(commands=>{commands.forEach(({type:type,checkTargetColumn:checkTargetColumn,targetColumn:targetColumn})=>{if("delete"!==type)if(checkTargetColumn)validateColumnPresence(this.#columns,targetColumn,"Target column for merge is not present in target data.");else{if(sourceColumns.length!==targetColumns.length)throw new Error("Source and target column count mismatch for full insert/update");sourceColumns.forEach(col=>validateColumnPresence(targetColumns,col,"Source columns don't match target for full insert/update"))}})});const emptyTargetRow={};targetColumns.forEach(col=>emptyTargetRow[col]=null);const emptySourceRow={};return sourceColumns.forEach(col=>emptySourceRow[col]=null),this.#internalCreateInstance(merge,{source:source,matchOnCondition:matchOnCondition,commandBuffer:commandBuffer,emptyTargetRow:emptyTargetRow,emptySourceRow:emptySourceRow},targetColumns)}}export{AppendGenerator,DeduplicateGenerator,GroupByGenerator,MeltGenerator,MergeGenerator,ObjectArray,PivotGenerator,SortGenerator,WindowGenerator};