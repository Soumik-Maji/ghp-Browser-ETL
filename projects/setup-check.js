import { ObjectArray } from "../modules/BETL/index.js";
import { ReadFile } from "../modules/file-reader/index.js";
import { CSV2JSON } from "../modules/toJSON-convertor/index.js";
import { Exporter } from "../modules/Exporter/index.js";

export function main() {
  console.log("Working");

  console.log(ObjectArray);
  console.log(ReadFile);
  console.log(CSV2JSON);
  console.log(Exporter);

  console.log("Setup check PASSED");
}
