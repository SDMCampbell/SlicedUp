module.exports=({width,height,fps,seconds,rate})=>{
// ISO BMFF, two contiguous tracks of fixed duration samples, no B-frames.
const bytes=(...a)=>Buffer.from(a),zeros=n=>Buffer.alloc(n),str=s=>Buffer.from(s,'ascii')
const u16=n=>bytes(n>>8,n),u32=n=>bytes(n>>24,n>>16,n>>8,n)
const cat=(...a)=>Buffer.concat(a)
function box(k,...a){let b=cat(str(k),...a);return cat(u32(b.length+4),b)}
const full=(k,...a)=>box(k,u32(0),...a)
const matrix=cat(u32(65536),zeros(12),u32(65536),zeros(12),u32(0x40000000))
function track(video,t,start){
 const id=video?1:2,dur=seconds*1000
 const header=box('tkhd',u32(7),zeros(8),u32(id),zeros(4),u32(dur),zeros(12),u16(video?0:256),u16(0),matrix,u32(video?width*65536:0),u32(video?height*65536:0))
 const media=full('mdhd',zeros(8),u32(video?fps:rate),u32(video?t.lens.length:1024*t.lens.length),u16(0x55c4),u16(0))
 const handler=full('hdlr',u32(0),str(video?'vide':'soun'),zeros(12),str(video?'Video\0':'Sound\0'))
 const dinf=box('dinf',full('dref',u32(1),box('url ',u32(1))))
 let codec
 if(video)codec=box('avc1',zeros(6),u16(1),zeros(16),u16(width),u16(height),u32(72*65536),u32(72*65536),zeros(4),u16(1),zeros(32),u16(24),u16(65535),box('avcC',t.cfg))
 else{
  const desc=(n,...a)=>cat(bytes(n,cat(...a).length),...a)
  const cfg=desc(4,bytes(64,21,0,6,0),u32(160000),u32(128000),desc(5,t.cfg))
  const esds=full('esds',desc(3,u16(2),bytes(0),cfg,desc(6,bytes(2))))
  codec=box('mp4a',zeros(6),u16(1),zeros(8),u16(1),u16(16),u32(0),u32(rate*65536),esds)
 }
 const stbl=box('stbl',full('stsd',u32(1),codec),full('stts',u32(1),u32(t.lens.length),u32(video?1:1024)),
 video?full('stss',u32(t.keys.length),...t.keys.map(u32)):zeros(0),
 full('stsc',u32(1),u32(1),u32(t.lens.length),u32(1)),
 full('stsz',u32(0),u32(t.lens.length),...t.lens.map(u32)),full('stco',u32(1),u32(start)))
 const minf=box('minf',video?box('vmhd',u32(1),zeros(8)):full('smhd',zeros(4)),dinf,stbl)
 return box('trak',header,box('mdia',media,handler,minf))
}
function mp4(v,a){
 let f=box('ftyp',str('isom'),u32(512),str('isomiso2avc1mp41'))
 let m=full('mvhd',zeros(8),u32(1000),u32(seconds*1000),u32(65536),u16(256),zeros(10),matrix,zeros(24),u32(3))
 let data=box('mdat',v.data,a?a.data:zeros(0))
 return cat(f,data,box('moov',m,track(true,v,f.length+8),a?track(false,a,f.length+8+v.data.length):zeros(0)))
}
return {mp4,u16,u32,cat,str}
}
