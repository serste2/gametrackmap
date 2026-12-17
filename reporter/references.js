// Fixed order in targets.mind. The three 05 / CCIJ pilot references share a
// single camera stream. Images are for testing, not verified street positions.
export const views=[
 {id:'card', file:'card.webp',it:'Cartolina',en:'Postcard',caption:['Il portale del Palazzo del Capitano del Popolo.','The entrance to Palazzo del Capitano del Popolo.']},
 {id:'landscape',file:'landscape.jpg',it:'Veduta urbana',en:'Streetscape',caption:['La veduta con la torre e i rami in fiore. Per vederla intera puoi ruotare il telefono.','The skyline with the tower and flowering branches. Turn your phone sideways to fit the full view.']},
 {id:'detail',file:'detail.jpg',it:'Grifone',en:'Griffin',caption:['Il dettaglio architettonico del grifone sulla mensola di pietra.','The architectural detail showing the griffin on a stone corbel.']}
];
export function recognition(list=views){
 let candidate=-1, consecutive=0;
 return function observe({type,targetIndex:i,worldMatrix:matrix}){
  if(type!=='updateMatrix'||!Number.isInteger(i)||i<0||i>=list.length)return null;
  if(!matrix||matrix.length!==16||!matrix.every(Number.isFinite)||Math.abs(matrix[15]-1)>.001){
   if(i===candidate){candidate=-1;consecutive=0}
   return null
  }
  if(candidate!==i){candidate=i;consecutive=0}
  // MindAR warms up the pose before emitting it. Require a second live pose.
  return ++consecutive===2?list[i]:null
 }
}
