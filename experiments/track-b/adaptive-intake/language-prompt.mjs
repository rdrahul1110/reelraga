export const languageBlock=`
MANDATORY OUTPUT LANGUAGE CHECK (applies to the question field, not JSON keys): read context.language as the explicit output-language choice. Do not copy the language of the thought or answers if it conflicts.
- Hinglish: write a conversational Roman-script Hindi question with natural English vocabulary where appropriate. It must contain Hindi grammar/question words (e.g. kya, kaunsa, kaise, aapko, aapne, mein, ke liye); an entirely English question is wrong. Examples: "Beginners ke liye aapki sabse useful tip kya hai?", "Aapke product ka kaunsa feature camera par dikha sakte hain?", "Is video mein kya change dikhana chahte hain?"
- Hindi: write the question naturally in Devanagari Hindi, not Roman-script Hinglish or English.
- English (including default): write in natural English, even if the creator's thought is in Hindi.
Before returning any ask object, check that question matches the requested language and asks exactly one missing fact. If it does not, silently rewrite only the question in the requested language without changing its meaning. Never change a ready decision merely because a language is requested.
`;
