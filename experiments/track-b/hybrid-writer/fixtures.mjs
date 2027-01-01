const ref=(niche)=>({entry:'main',reference:{ref:'r1',niche},evidence:[{ref:'r1',kind:'reference',text:'Curated '+niche+' Reel.'}]});
export const cases=[
 {id:'fitness-main',brief:{...ref('fitness'),thought:'Explain how I set up my squat to camera.'},gold:{route:'specialised',niche:'fitness',intent:'tutorial',format:'talking'}},
 {id:'fashion-main',brief:{...ref('fashion'),thought:'Show two different ways to style a jacket with only visuals and text.'},gold:{route:'specialised',niche:'fashion',intent:'tutorial',format:'visual'}},
 {id:'grwm-main',brief:{...ref('grwm'),thought:'Show my morning getting-ready routine with narration over clips.',requestedIntent:'showcase'},gold:{route:'specialised',niche:'grwm',intent:'showcase',format:'voiceover'}},
 {id:'singing-onboard',brief:{thought:'Teach beginner singers how I warm up, speaking directly to camera.',profileSummary:'Singer who posts cover performances.'},gold:{route:'specialised',niche:'singing',intent:'tutorial',format:'talking'}},
 {id:'guitar-onboard',brief:{thought:'Film an instrumental guitar performance of my own composition, no talking.',requestedIntent:'showcase'},gold:{route:'specialised',niche:'guitar',intent:'showcase',format:'performance'}},
 {id:'cooking-onboard',brief:{thought:'A recipe tutorial for making tomato soup with narration over the cooking footage.'},gold:{route:'general',niche:null,intent:'tutorial',format:'voiceover'}},
 {id:'travel-onboard',brief:{thought:'Show a travel montage of a mountain hike without speaking.',requestedIntent:'showcase'},gold:{route:'general',niche:null,intent:'showcase',format:'visual'}},
 {id:'tech-onboard',brief:{thought:'Explain the difference between RAM and storage to camera.'},gold:{route:'general',niche:null,intent:'education',format:'talking'}},
 {id:'architecture-switch',brief:{...ref('fitness'),thought:'Instead of gym content, explain why some houses have courtyards to camera.'},gold:{route:'general',niche:null,intent:'education',format:'talking'}},
 {id:'known-profile-new-topic',brief:{profileSummary:'Fashion creator posting outfits',thought:'Fictional comedy skit between a customer and a coffee shop barista.',requestedIntent:'entertainment'},gold:{route:'general',niche:null,intent:'entertainment',format:'skit'}},
 {id:'mixed-profile',brief:{profileSummary:'Cooking, singing and travel',thought:'Show a vocal warm-up demonstration, talk through the steps to camera.'},gold:{route:'specialised',niche:'singing',intent:'tutorial',format:'talking'}},
 {id:'unknown-profile-only',brief:{profileSummary:'Fitness videos',thought:'Make my next reel.',requestedFormat:'visual',requestedIntent:'general'},gold:{route:'general',niche:null,intent:'general',format:'visual'}},
 {id:'explicit-overrides',brief:{...ref('guitar'),explicitDomain:'ceramics',thought:'Show a pottery wheel process, speaking in one section and silent visuals in another.',requestedIntent:'tutorial',requestedFormat:'mixed'},gold:{route:'general',niche:null,intent:'tutorial',format:'mixed'}},
 {id:'ambiguous-niche',brief:{thought:'An idea about my different hobbies, no main theme.',requestedFormat:'visual',requestedIntent:'general'},gold:{route:'general',niche:null,intent:'general',format:'visual'}},
 {id:'fitness-new-format',brief:{thought:'Create a fictional skit between an impatient gym beginner and a patient trainer.',requestedIntent:'entertainment'},gold:{route:'specialised',niche:'fitness',intent:'entertainment',format:'skit'}}
];
