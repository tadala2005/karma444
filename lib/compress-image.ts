export async function compressImage(file:File):Promise<File>{
 const bitmap=await createImageBitmap(file);try{
 if(bitmap.width*bitmap.height>40_000_000)throw new Error("Image dimensions are too large.");
 const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 const ctx=canvas.getContext("2d");if(!ctx)return file;ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
 let blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",0.82));
 if(blob&&blob.size>350_000)blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",0.70));
 if(!blob||blob.type!=="image/webp"||blob.size>=file.size)return file;
 return new File([blob],file.name.replace(/\.[^.]+$/,"")+".webp",{type:"image/webp"});
 }finally{bitmap.close();}
}
