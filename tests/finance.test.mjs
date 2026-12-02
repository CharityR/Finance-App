import test from "node:test";
import assert from "node:assert/strict";
import {historyChange,historyScale} from "../lib/history-chart.ts";
import {valueForUnits,summarize,DEFAULT_SETTINGS,monthSummary} from "../lib/finance.ts";
test("small net worth decline is presented proportionately",()=>{const points=[{date:"2026-12-01",value:611037865},{date:"2026-12-02",value:609716022}];const change=historyChange(points);assert.equal(change.amount,-1321843);assert.equal(change.percent.toFixed(2),"-0.22");const scale=historyScale(points);assert.ok((scale.top-scale.bottom)>Math.abs(change.amount)*10);assert.ok(scale.bottom<=points[1].value&&scale.top>=points[0].value);});
test("zero or negative starting balance has no misleading percent",()=>{assert.equal(historyChange([{date:"a",value:0},{date:"b",value:100}]).percent,null);assert.equal(historyChange([{date:"a",value:-100},{date:"b",value:100}]).percent,null);assert.equal(historyChange([{date:"a",value:100}]),null);});
test("investment units use exact integer minor units",()=>{assert.equal(valueForUnits(401000000,115940),46491940);assert.equal(valueForUnits(500000,12345),6173);});
test("net worth counts assets once and subtracts debt",()=>{const data={settings:{...DEFAULT_SETTINGS},holdings:[{category:"Cash",currency:"NGN",amountMinor:53460000},{category:"Investments",currency:"NGN",amountMinor:20000000},{category:"Debt",currency:"NGN",amountMinor:10000000}],transactions:[]};assert.equal(summarize(data).netWorth,63460000);});
