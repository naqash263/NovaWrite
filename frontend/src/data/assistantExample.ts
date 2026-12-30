// Recorded test conversations with the website assistant, copied word for word from a run of
// "Assistant check (real answers)" on GitHub. Never write or correct a reply here by hand: run it again.
export interface ChatExample {
  title: string;
  caption: string;
  lang: 'en' | 'ar';
  lines: { q: string; reply: string; status: 'answered' | 'unknown' | 'handover' | 'off_topic' }[];
}

export const chatExamples: Partial<Record<'english' | 'arabic', ChatExample>> = {
  english: {
    title: "Test chat: a clinic asks",
    lang: 'en',
    caption: "Test questions, recorded on 30 December 2026. The replies are unchanged. The price and the start date go to a person.",
    lines: [
      {
        q: "Hi, I have a small clinic in Sharjah. Can a WhatsApp assistant answer patients at night?",
        reply: "Yes. A customer assistant on WhatsApp can reply at any hour, including when your clinic is closed. It answers from content you approve, collects details, and can take booking requests for your team to confirm. Naqash can discuss your clinic's needs on WhatsApp or through the contact form.",
        status: 'answered',
      },
      {
        q: "What if it does not know the answer?",
        reply: "The assistant answers only from content you have approved. When it does not know, it says so, and it can pass the conversation to a person. Naqash can explain how this would work for your clinic on WhatsApp or through the contact form.",
        status: 'answered',
      },
      {
        q: "Ok, how much is it? Can you start next week?",
        reply: "Naqash gives a fixed quote only after a short discovery, so there is no price I can state here. Naqash cannot agree to a start date from this chat either. Please contact Naqash on WhatsApp or through the contact form, and share your clinic's needs and preferred timing.",
        status: 'handover',
      },
    ],
  },
  arabic: {
    title: "Test chat in Arabic: a restaurant asks",
    lang: 'ar',
    caption: "Test questions, recorded on 30 December 2026. The replies are unchanged. The owner asks about taking orders, about customers who write in dialect, and then for a person.",
    lines: [
      {
        q: "السلام عليكم، عندي مطعم في دبي وأريد مساعد واتساب يستقبل الطلبات بالعربي",
        reply: "وعليكم السلام. نعم، يمكن لمساعد واتساب الذي يبنيه Naqash أن يستقبل طلبات العملاء بالعربية، فيجمع التفاصيل ويتحقق من التوفر في نظامك ويطلب من العميل التأكيد، ويُفضل أن يقبل فريقك كل طلب قبل تأكيده، على الأقل في البداية. أما التكلفة فتُحدد بعرض سعر ثابت بعد جلسة استكشاف قصيرة.",
        status: 'answered',
      },
      {
        q: "وإذا العميل كتب باللهجة وما فهم البوت؟",
        reply: "المساعد يُختبر بأسئلة مكتوبة كما يكتب عملاؤك فعلاً، ويشمل اللهجات الشائعة والرسائل المختلطة باللغتين، ويراجع قارئ متمكن من العربية الإجابات قبل الإطلاق. وإذا لم يفهم المساعد ما قصده العميل، يحوّل المحادثة إلى شخص من فريقك. يمكنك التواصل مع Naqash عبر واتساب أو نموذج التواصل لمناقشة مطعمك.",
        status: 'answered',
      },
      {
        q: "ممكن أكلم شخص؟",
        reply: "نعم، يمكنك التواصل مع Naqash مباشرة عبر واتساب أو من خلال نموذج التواصل، وسيرد عليك شخصياً. يُفضل أن تذكر نوع مطعمك والطلبات التي تريد أتمتتها، ليتمكن من اقتراح خطوة أولى مناسبة.",
        status: 'handover',
      },
    ],
  },
};
