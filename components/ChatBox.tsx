'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Message {
  id: string;
  sender_id: string;
  message: string;
  created_at: string;
}

export default function ChatBox({ orderId, currentUserId, onClose }: { orderId: string, currentUserId: string, onClose: () => void }) {
  const supabase = createClient()
  const [messages, setMessages] = useState<Message[]>([])
  const [inputMsg, setInputMsg] = useState('')
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    const fetchMessages = async () => {
      const { data } = await supabase
        .from('chats')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: true })
      
      if (data) setMessages(data)
      setLoading(false)
      setTimeout(scrollToBottom, 100)
    }
    fetchMessages()

    const channel = supabase
      .channel(`chat-${orderId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chats', filter: `order_id=eq.${orderId}` },
        (payload) => {
          setMessages(prev => [...prev, payload.new as Message])
          setTimeout(scrollToBottom, 100)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [orderId, supabase])

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputMsg.trim()) return

    const msg = inputMsg.trim()
    setInputMsg('')

    await supabase.from('chats').insert({
      order_id: orderId,
      sender_id: currentUserId,
      message: msg
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-center items-end sm:items-center bg-black/50 p-0 sm:p-4 animate-in fade-in">
      <div className="bg-white w-full sm:max-w-md h-[80vh] sm:h-[600px] sm:rounded-2xl flex flex-col shadow-2xl rounded-t-2xl animate-in slide-in-from-bottom-8">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-white rounded-t-2xl">
          <h3 className="font-bold text-gray-900 flex items-center gap-2">
            <span className="text-xl">💬</span> Chat
          </h3>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50 space-y-3">
          {loading ? (
            <div className="flex justify-center py-10">
              <span className="animate-spin h-6 w-6 border-2 border-emerald-600 border-t-transparent rounded-full"></span>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center text-gray-400 text-sm py-10">
              Belum ada pesan. Sapa sekarang!
            </div>
          ) : (
            messages.map((msg, i) => {
              const isMe = msg.sender_id === currentUserId
              return (
                <div key={msg.id || i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${isMe ? 'bg-emerald-600 text-white rounded-br-sm' : 'bg-white border border-gray-100 text-gray-900 rounded-bl-sm shadow-sm'}`}>
                    <p className="text-sm">{msg.message}</p>
                    <span className={`text-[10px] mt-1 block ${isMe ? 'text-emerald-200 text-right' : 'text-gray-400 text-left'}`}>
                      {new Date(msg.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={sendMessage} className="p-3 bg-white border-t border-gray-100 flex gap-2">
          <input 
            type="text" 
            value={inputMsg}
            onChange={(e) => setInputMsg(e.target.value)}
            placeholder="Ketik pesan..."
            className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-2 text-sm focus:ring-emerald-500 focus:border-emerald-500"
          />
          <button 
            type="submit"
            disabled={!inputMsg.trim()}
            className="bg-emerald-600 text-white rounded-full p-2 h-10 w-10 flex items-center justify-center hover:bg-emerald-700 transition-colors disabled:opacity-50"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
          </button>
        </form>
      </div>
    </div>
  )
}
