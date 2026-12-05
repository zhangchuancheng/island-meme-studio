/* Encode from presentation timestamps so slow machines can export every caption frame. */
async function encodeMovie(track, seconds, draw, progress) {
  if(!window.VideoEncoder || !window.AudioEncoder)throw Error('当前浏览器缺少视频编码功能，请用新版 Edge 或 Chrome 打开此页导出。');
  const fps=24, frames=Math.ceil(seconds*fps), length=Math.ceil(frames/fps*track.rate);
  const profiles=[
    {ext:'mp4',videoCodec:'avc1.42001f',audioCodec:'mp4a.40.2',videoId:'avc',audioId:'aac'},
    {ext:'webm',videoCodec:'vp8',audioCodec:'opus',videoId:'V_VP8',audioId:'A_OPUS'}
  ];
  for(const format of profiles) {
    const videoConfig={codec:format.videoCodec,width:720,height:720,bitrate:2000000,framerate:fps,latencyMode:'realtime'};
    const audioConfig={codec:format.audioCodec,sampleRate:track.rate,numberOfChannels:1,bitrate:96000};
    if(!(await VideoEncoder.isConfigSupported(videoConfig)).supported || !(await AudioEncoder.isConfigSupported(audioConfig)).supported)continue;
    const lib=videoMuxers[format.ext],target=new lib.ArrayBufferTarget();
    const mux=new lib.Muxer({target,video:{codec:format.videoId,width:720,height:720,frameRate:fps},
      audio:{codec:format.audioId,sampleRate:track.rate,numberOfChannels:1},
      firstTimestampBehavior:'offset',...(format.ext==='mp4'?{fastStart:'in-memory'}:{})});
    let failure=null;
    const onError=e=>{failure=e;};
    const video=new VideoEncoder({output:(chunk,meta)=>mux.addVideoChunk(chunk,meta),error:onError});
    const audio=new AudioEncoder({output:(chunk,meta)=>mux.addAudioChunk(chunk,meta),error:onError});
    try{
      video.configure(videoConfig);audio.configure(audioConfig);
      const samples=new Float32Array(length);samples.set(track.pcm);
      const block=format.ext==='mp4'?1024:960;
      for(let i=0;i<length;i+=block){
        const data=samples.subarray(i,i+block);
        const part=new AudioData({format:'f32',sampleRate:track.rate,numberOfFrames:data.length,numberOfChannels:1,
          timestamp:Math.round(i/track.rate*1e6),data});
        try{audio.encode(part);}finally{part.close();}
      }
      await audio.flush();
      for(let i=0;i<frames;i++){
        draw(i/fps);
        const frame=new VideoFrame(scene.canvas,{timestamp:Math.round(i/fps*1e6),duration:Math.round(1e6/fps)});
        try{video.encode(frame,{keyFrame:i%24===0});}finally{frame.close();}
        if(i%24===23||i===frames-1){await video.flush();progress((i+1)/frames);}
        if(failure)throw failure;
      }
      mux.finalize();
      return {blob:new Blob([target.buffer],{type:'video/'+format.ext}),ext:format.ext};
    }finally{
      if(audio.state!=='closed')audio.close();
      if(video.state!=='closed')video.close();
    }
  }
  throw Error('当前浏览器没有可用的音视频编码器，请使用新版 Edge 或 Chrome 导出。');
}
