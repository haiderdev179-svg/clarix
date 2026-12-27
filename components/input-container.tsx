"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowUp, Loader2, Paperclip } from "lucide-react";
import { toast } from "sonner";

import {
  PromptInput,
  PromptInputBody,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";

//uuid
import{ v4 as uuidv4 } from 'uuid';
import { threadId } from "worker_threads";
import { useChatStore } from "@/store/chat-store";

function InputContainer() {

  const { selectedModel } = useChatStore();
 
  const [input, setInput] = useState('');

  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function uploadPdf(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/documents", { method: "POST", body: form });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Upload failed.");
      toast.success(`${file.name} saved (${data.pages} pages).`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  //Using useRouter() for redirecting the user to new thread conversation page after enter any word or keyword
  const router = useRouter();  //Note: useRouter() runs on client side

  const params = useParams();
 
  //getting the thread_id of current page 
  const finalThreadUrlId = params.thread_id; //this will return undefined if the user is on home page 

  //generatedId  add to finalThreadId, if not generate a new random uuid
 const [generatedId] = useState(() => uuidv4());

 const finalThreadId = finalThreadUrlId || generatedId;

//getting chatInstance from useChatStore
 const {chatInstance} = useChatStore();

 const { messages, sendMessage, error } = useChat({
  chat: chatInstance,
 });

return (
  <div className="flex flex-col items-center w-full max-w-200 mx-auto pb-6">
    {error && <p role="alert" className="mb-2 text-sm text-red-400">{error.message}</p>}
    <PromptInput
      className="w-full bg-[#2f2f2f] rounded-[32px]"
      onSubmit={async (message) => {
        if(!message.text) return;
        try {
          await sendMessage(message, {
            body: {
              threadId: finalThreadId,
              selectedModel: selectedModel,
            }
          });
          setInput("");
          // a refused message has no chat to open
          if (chatInstance.status === "error") return;
          // we are on home page, Redirecting to the new thread id
          if (!finalThreadUrlId) {
            router.push(`/chat/${finalThreadId}`);
          }
        } catch (err) {
          console.error("sendMessage error:", err);
        }
      }}
    >
      <PromptInputBody className="flex items-end w-full">
        <input
          ref={fileInput}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // so the same file can be picked again
            if (file) uploadPdf(file);
          }}
        />
        <button
          type="button"
          aria-label="Upload a PDF"
          title="Upload a PDF"
          disabled={uploading}
          onClick={() => fileInput.current?.click()}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-300 hover:bg-[#424242] disabled:opacity-50 transition-all mb-0.5"
        >
          {uploading ? <Loader2 className="animate-spin" /> : <Paperclip />}
        </button>
        <div className="flex-1 min-w-0 items-center justify-center w-full h-full pl-3">
          <PromptInputTextarea
            onChange={(e) => {
              setInput(e.target.value);
            }} 
            value={input}
            placeholder="Ask anything"
            className="w-full flex items-center justify-center bg-transparent border-none focus:ring-0 focus-visible:ring-0 py-3 text-[18px] text-zinc-100 placeholder:text-[#676767] resize-none min-h-11 max-h-50 leading-tight"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0 mb-0.5">
          <button
            type="submit"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-black hover:bg-[#ececec] transition-all"
          >
            <ArrowUp />
          </button>
        </div>
      </PromptInputBody>
    </PromptInput>
  </div>
);
  }

export default InputContainer;
