
import { GoogleGenAI, LiveServerMessage, Modality, Blob, Type } from "@google/genai";
import { TranscriptionLanguage, LANGUAGE_LABELS } from "../types";

// Note: Always use process.env.API_KEY directly when initializing GoogleGenAI.

export const transcribeAudioFile = async (
  base64Data: string,
  mimeType: string,
  language: TranscriptionLanguage
) => {
  // Correct initialization using process.env.API_KEY directly
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const langName = LANGUAGE_LABELS[language];
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        {
          text: `Transcribe this audio file accurately in ${langName}. Provide only the transcription text, no preamble.`,
        },
      ],
    },
    config: {
      temperature: 0.1,
    }
  });

  // response.text is a property, not a method.
  return response.text || "Transcription failed or returned empty.";
};

// Live session helper functions
export function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const createLiveTranscriptionSession = async (
  language: TranscriptionLanguage,
  onTranscription: (text: string) => void,
  onError: (error: string) => void
) => {
  // Correct initialization using process.env.API_KEY directly
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const langName = LANGUAGE_LABELS[language];

  const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

  const sessionPromise = ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-12-2025',
    callbacks: {
      onopen: () => {
        const source = inputAudioContext.createMediaStreamSource(stream);
        const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
          const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
          const int16 = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) {
            int16[i] = inputData[i] * 32768;
          }
          const pcmBlob: Blob = {
            data: encode(new Uint8Array(int16.buffer)),
            mimeType: 'audio/pcm;rate=16000',
          };
          // CRITICAL: Solely rely on sessionPromise resolves and then call `session.sendRealtimeInput`
          sessionPromise.then((session) => {
            session.sendRealtimeInput({ media: pcmBlob });
          });
        };
        source.connect(scriptProcessor);
        scriptProcessor.connect(inputAudioContext.destination);
      },
      onmessage: async (message: LiveServerMessage) => {
        if (message.serverContent?.inputTranscription) {
          onTranscription(message.serverContent.inputTranscription.text);
        }
        // Even if primarily transcription, handling audio parts if they arrive is mandatory per guidelines
        const audioPart = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
        if (audioPart) {
          // In this specific transcriber, we only care about text, but we acknowledge the audio part exists.
        }
      },
      onerror: (e) => {
        console.error(e);
        onError("Live session error.");
      },
      onclose: () => {
        inputAudioContext.close();
        stream.getTracks().forEach(t => t.stop());
      },
    },
    config: {
      responseModalities: [Modality.AUDIO], // Must contain exactly Modality.AUDIO
      inputAudioTranscription: {},
      systemInstruction: `You are a real-time speech-to-text transcriber for the language: ${langName}. Listen to the audio and provide accurate transcriptions.`,
    },
  });

  return sessionPromise;
};
