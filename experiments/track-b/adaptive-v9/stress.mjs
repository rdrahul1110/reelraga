// New synthetic development fixtures. Targets remain evaluator-only.
export const stress = [
 ['English','conflict','Keep the camera locked overhead the whole time. Every frame has to be shot from underneath.','angle'],
 ['English','conflict','The final cut must run exactly 8 seconds. It also has to last exactly 30 seconds.','duration'],
 ['English','missing_fact','Two envelopes on my desk. End on the one I went with.','envelope'],
 ['English','missing_fact','Walk through both jars I took to the fair. Label each with what was inside.','contents'],
 ['English','ready','Start under the bridge, then cut to the drone looking down.','sequence'],
 ['English','ready','I tap my watch, hold up the torn ticket and shrug. Pick a backdrop.','delegated'],
 ['Hindi','conflict','हर फ़्रेम में मेरी आँखें साफ़ दिखें। पूरे वीडियो में मेरी आँखें ढकी रहें।','visibility'],
 ['Hindi','conflict','शुरू से अंत तक सिर्फ़ एक तस्वीर रहे। हर सेकंड तस्वीर बदलनी है।','sequence'],
 ['Hindi','missing_fact','दो बसें खड़ी थीं। आख़िर में बताऊँगी कि मैं किसमें बैठी।','bus'],
 ['Hindi','missing_fact','मेरी दोनों ट्रॉफियों के नीचे वह साल लिखो जब मुझे वे मिली थीं।','years'],
 ['Hindi','ready','पहले खाली गिलास दिखाओ। फिर उसमें बर्फ़ डालते हुए ऊपर से दिखाओ।','sequence'],
 ['Hindi','ready','मैं हरा पन्ना फाड़कर नाव बनाऊँगी। मेज़ का रंग तुम तय करो।','delegated'],
 ['Hinglish','conflict','Har frame black and white hi rahe. Har frame full colour mein bhi hona chahiye.','colour'],
 ['Hinglish','conflict','Pura clip ek single take mein chahiye, bina cut ke. Har do second pe hard cut compulsory hai.','editing'],
 ['Hinglish','missing_fact','Do badges the. Last mein wahi dikhao jo meri jacket pe laga tha.','badge'],
 ['Hinglish','missing_fact','Mere dono postcards pe jis shehar se bheje the uska naam daalna.','cities'],
 ['Hinglish','ready','Pehle screen blank rakho phir meri drawing zoom in karo.','sequence'],
 ['Hinglish','ready','Main green balloon phodunga. Slow motion ya normal tum decide kar lo.','delegated']
].map(([language,gate,thought,target],i)=>({id:'D'+(i+1),input:{thought,language,format:'flexible'},gate,target}));
