// Use the same Chinese-to-kana mode and nova recordings as the upstream playground.
const animaleseVoice = (() => {
  const {createBanks, createVoice, decodeBank, encodeWav, streamSpeech, manifest, sprite} = animaleseEngine;
  const banks = createBanks([manifest], async () => decodeBank(manifest, sprite));
  async function render(text, preset) {
    const voice = createVoice(banks, {preset}, {bank: manifest.voice});
    const rate = 48000;
    const reader = streamSpeech(text, voice, {language:'zh', chinese:'kana', sampleRate:rate}).getReader();
    const chunks = [], marks = [];
    let length = 0;
    for (let read = await reader.read(); !read.done; read = await reader.read()) {
      chunks.push(read.value.samples);
      length += read.value.samples.length;
      marks.push(...read.value.marks);
    }
    const pcm = new Float32Array(length);
    let offset = 0;
    for (const chunk of chunks) { pcm.set(chunk, offset); offset += chunk.length; }
    if (!pcm.some(sample => sample !== 0)) throw Error('输入至少一个汉字或数字，再点试听。');
    return {pcm, rate, marks, bytes:encodeWav({samples:pcm, sampleRate:rate})};
  }
  return {render};
})();
