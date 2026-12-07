import {test} from "node:test";
import {strict as assert} from "node:assert";
import {commissionAmount,confirmedSalesStatuses} from "../lib/creator-core";
test("whole MWK commission is rounded deterministically",()=>{assert.equal(commissionAmount(15000,800),1200);assert.equal(commissionAmount(15,1000),2);assert.equal(commissionAmount(35000,0),0);assert.equal(commissionAmount(2147483647,10000),2147483647);});
test("invalid commission terms rejected",()=>{for(const rate of [-1,10001,1.2,NaN])assert.throws(()=>commissionAmount(1000,rate));assert.throws(()=>commissionAmount(-1,100));});
test("unverified or refunded sales excluded",()=>{for(const status of ["PAID_REVIEW","PENDING","REFUNDED","CANCELLED","FAILED"])assert.equal((confirmedSalesStatuses as readonly string[]).includes(status),false);});

import {csvCell,csvRows} from "../lib/report-csv";
test("commercial CSV escapes quotes and spreadsheet formula text",()=>{assert.equal(csvCell('=1+1'),`"'=1+1"`);assert.equal(csvCell('  +1'),`"'  +1"`);assert.equal(csvCell('Artist "A"'),`"Artist ""A"""`);assert.equal(csvRows([["Name",1]]),'"Name","1"\r\n');});
