// Decode each fixture into one button mask per 1/120 second step.
// Bits: right, left, A held, B held, A pressed, B pressed.
module.exports=require('./runs.json').map(run=>run.flatMap(([mask,count])=>Array(count).fill(mask)));
