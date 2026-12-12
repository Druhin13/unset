function exportMetadata(){return {generator:'Unset',version:'1.0.0',developer:'Druhin Tarafder',developerUrl:'https://druh.in',github:'https://github.com/Druhin13',repository:'https://github.com/Druhin13/unset',softwareCopyright:'© '+new Date().getFullYear()+' Druhin Tarafder',exportedAt:new Date().toISOString()}}
function provenance(m){return 'Generated with '+m.generator+' v'+m.version+' by '+m.developer+' ('+m.developerUrl+'). Software copyright: '+m.softwareCopyright+'. GitHub: '+m.github+(m.repository?'. Source repository: '+m.repository:'')+'. Exported: '+m.exportedAt+'.'}
function metadataHTML(m){const esc=v=>String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');return Object.entries({generator:m.generator+' v'+m.version,'unset:developer':m.developer,'unset:developer-url':m.developerUrl,'unset:github':m.github,...(m.repository?{'unset:repository':m.repository}:{}),'unset:software-copyright':m.softwareCopyright,'unset:exported-at':m.exportedAt}).map(([key,val])=>'<meta name="'+key+'" content="'+esc(val)+'">').join('')}
function metadataComment(m){return '<!-- '+provenance(m).replace(/--/g,'- -')+' -->\n'}
const metadataEncoder=new TextEncoder();
function metadataJoin(...parts){const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let offset=0;for(const p of parts){out.set(p,offset);offset+=p.length}return out}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function pngMetadataChunk(key,value){const type=metadataEncoder.encode('iTXt'),payload=metadataJoin(metadataEncoder.encode(key),new Uint8Array(5),metadataEncoder.encode(value)),data=metadataJoin(type,payload),out=new Uint8Array(data.length+8),view=new DataView(out.buffer);view.setUint32(0,payload.length);out.set(data,4);let crc=0xffffffff;for(const b of data)crc=crcTable[(crc^b)&255]^(crc>>>8);view.setUint32(out.length-4,(crc^0xffffffff)>>>0);return out}
async function attributedPNG(blob,m){const tail=new Uint8Array(await blob.slice(-12).arrayBuffer());if(tail.length!==12||String.fromCharCode(...tail.slice(4,8))!=='IEND')throw new Error('Unexpected PNG structure');const entries={Software:m.generator+' v'+m.version,Comment:provenance(m),'Unset Developer':m.developer,'Unset Website':m.developerUrl,'Unset GitHub':m.github,...(m.repository?{'Unset Repository':m.repository}:{}),'Unset Software Copyright':m.softwareCopyright,'Unset Exported At':m.exportedAt};return new Blob([blob.slice(0,-12),...Object.entries(entries).map(([k,v])=>pngMetadataChunk(k,v)),tail],{type:'image/png'})}
function ebmlSize(value,width=0){const n=BigInt(value);let w=width||1;if(!width)while(w<8&&n>=(1n<<BigInt(7*w))-1n)w++;if(n<0||n>=(1n<<BigInt(7*w))-1n)throw new Error('WebM metadata size overflow');let v=n|(1n<<BigInt(7*w));const out=new Uint8Array(w);for(let i=w-1;i>=0;i--){out[i]=Number(v&255n);v>>=8n}return out}
function ebmlRead(bytes,offset,isId=false){const first=bytes[offset];if(!first)throw new Error('Invalid WebM element');let width=1,mask=128;while(!(first&mask)&&width<8){width++;mask>>=1}if(offset+width>bytes.length||isId&&width>4)throw new Error('Truncated WebM element');let value=BigInt(isId?first:first&(mask-1));for(let i=1;i<width;i++)value=(value<<8n)|BigInt(bytes[offset+i]);return {width,value,unknown:!isId&&value===(1n<<BigInt(7*width))-1n}}
function ebmlElement(id,...parts){const data=metadataJoin(...parts);return metadataJoin(Uint8Array.from(id),ebmlSize(data.length),data)}
function ebmlVoid(length){if(length===0)return new Uint8Array(0);for(let width=1;width<=8;width++){const payload=length-1-width;if(payload>=0&&BigInt(payload)<(1n<<BigInt(width*7))-1n)return metadataJoin(Uint8Array.of(0xec),ebmlSize(payload,width),new Uint8Array(payload))}throw new Error('Cannot pad WebM header')}
function ebmlChildren(bytes,start,end){const elements=[];let offset=start;while(offset<end){const id=ebmlRead(bytes,offset,true),sizeOffset=offset+id.width,size=ebmlRead(bytes,sizeOffset),dataOffset=sizeOffset+size.width;if(size.unknown||size.value>BigInt(end-dataOffset))throw new Error('Unexpected WebM header element');const next=dataOffset+Number(size.value);elements.push({id:id.value,start:offset,sizeOffset,dataOffset,end:next});offset=next}return elements}
function ebmlUInt(value){let n=BigInt(value),a=[];do{a.unshift(Number(n&255n));n>>=8n}while(n);return Uint8Array.from(a)}
async function attributedWebM(blob,m){
 const tags={ENCODER:m.generator+' v'+m.version,COMMENT:provenance(m),UNSET_DEVELOPER:m.developer,UNSET_WEBSITE:m.developerUrl,UNSET_GITHUB:m.github,...(m.repository?{UNSET_REPOSITORY:m.repository}:{}),UNSET_SOFTWARE_COPYRIGHT:m.softwareCopyright,UNSET_EXPORTED_AT:m.exportedAt};
 const simple=Object.entries(tags).map(([k,v])=>ebmlElement([0x67,0xc8],ebmlElement([0x45,0xa3],metadataEncoder.encode(k)),ebmlElement([0x44,0x87],metadataEncoder.encode(v))));
 const newTag=ebmlElement([0x73,0x73],ebmlElement([0x63,0xc0]),...simple),tagID=[0x12,0x54,0xc3,0x67];
 const head=new Uint8Array(await blob.slice(0,262144).arrayBuffer());let offset=0;
 while(offset<head.length){const id=ebmlRead(head,offset,true),sizeOffset=offset+id.width,size=ebmlRead(head,sizeOffset),dataOffset=sizeOffset+size.width;
  if(id.value===0x18538067n){
   if(!size.unknown&&dataOffset+Number(size.value)!==blob.size)throw new Error('Unexpected WebM segment layout');
   const children=[];let pos=dataOffset,clusterStart=-1;
   while(pos<head.length){const childID=ebmlRead(head,pos,true);if(childID.value===0x1f43b675n){clusterStart=pos;break}const ss=ebmlRead(head,pos+childID.width),body=pos+childID.width+ss.width;if(ss.unknown||ss.value>BigInt(head.length-body))throw new Error('WebM header exceeds supported bounds');const end=body+Number(ss.value);children.push({id:childID.value,start:pos,dataOffset:body,end});pos=end}
   if(clusterStart<0)throw new Error('WebM cluster not found');
   const previousTags=children.filter(x=>x.id===0x1254c367n),seek=children.find(x=>x.id===0x114d9b74n);
   const merged=ebmlElement(tagID,...previousTags.map(x=>head.slice(x.dataOffset,x.end)),newTag);
   function segmentSize(extra){if(size.unknown)return head.slice(sizeOffset,dataOffset);try{return ebmlSize(size.value+BigInt(extra),size.width)}catch{return ebmlSize(size.value+BigInt(extra))}}
   if(seek){
    const entries=ebmlChildren(head,seek.dataOffset,seek.end).filter(x=>x.id===0x4dbbn).filter(x=>{const fields=ebmlChildren(head,x.dataOffset,x.end),target=fields.find(y=>y.id===0x53abn);return !target||!Array.from(head.slice(target.dataOffset,target.end)).every((v,i)=>v===tagID[i])||target.end-target.dataOffset!==tagID.length}).map(x=>head.slice(x.start,x.end));
    entries.push(ebmlElement([0x4d,0xbb],ebmlElement([0x53,0xab],Uint8Array.from(tagID)),ebmlElement([0x53,0xac],ebmlUInt(blob.size-dataOffset))));
    let reservedEnd=seek.end;for(const child of children){if(child.start===reservedEnd&&child.id===0xecn)reservedEnd=child.end}
    const available=reservedEnd-seek.start;let replacement=ebmlElement([0x11,0x4d,0x9b,0x74],...entries);
    if(replacement.length<=available&&available-replacement.length!==1){
     const edits=[{start:seek.start,end:reservedEnd,data:metadataJoin(replacement,ebmlVoid(available-replacement.length))},...previousTags.map(x=>({start:x.start,end:x.end,data:ebmlVoid(x.end-x.start)}))].sort((a,b)=>a.start-b.start);
     const parts=[blob.slice(0,sizeOffset),segmentSize(merged.length)];let from=dataOffset;for(const edit of edits){parts.push(blob.slice(from,edit.start),edit.data);from=edit.end}parts.push(blob.slice(from),merged);return new Blob(parts,{type:blob.type})
    }
    // Preserve the original indexed container if no header padding is available. The trailing Tags are still valid EBML metadata.
    const trailing=ebmlElement(tagID,newTag);return new Blob([blob.slice(0,sizeOffset),segmentSize(trailing.length),blob.slice(dataOffset),trailing],{type:blob.type})
   }
   // Native streaming MediaRecorder files typically have no seek index. Insert Tags at the first Cluster boundary so readers see them immediately.
   // Replace any existing Tags with equal-size Void elements; this keeps the existing header intact.
   const parts=[blob.slice(0,sizeOffset),segmentSize(merged.length)];let from=dataOffset;for(const x of previousTags){parts.push(blob.slice(from,x.start),ebmlVoid(x.end-x.start));from=x.end}parts.push(blob.slice(from,clusterStart),merged,blob.slice(clusterStart));return new Blob(parts,{type:blob.type});
  }
  if(size.unknown||size.value>BigInt(head.length))break;offset=dataOffset+Number(size.value)
 }
 throw new Error('WebM segment not found')
}
