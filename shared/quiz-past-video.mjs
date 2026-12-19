// Parse only a final, reviewed chapter link. No embeds or third-party requests at page load.
export function splitPastVideo(text) {
 const chapter = /\n解說影片：https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})&t=(0|[1-9]\d{0,4})s$/.exec(text);
 if (!chapter) return {text, video:null};
 const [,id,time]=chapter, seconds=Number(time);
 const clock=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 return {
  text:text.slice(0,chapter.index),
  video:{href:'https://www.youtube.com/watch?v='+id+'&t='+time+'s',label:'看這題的解說影片（YouTube，'+clock+'）↗'}
 };
}
