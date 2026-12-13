const strings = {
  title:['耶和華見證人','Jehovah’s Witness'], second:['聚會模擬器','Meeting Simulator'],
  fan:['非官方・同人諷刺模擬','Unofficial fan parody'],
  legal:['本遊戲為非官方同人諷刺作品，與任何宗教組織無關。','An unofficial fan parody with no affiliation to any religious organization.'],
  speed:['聚會速度','Meeting speed'],normal:['一般','Normal'],fast:['快速','Fast'],min:['分鐘','min'],
  start:['開始聚會','Start meeting'],loading:['正在準備會堂…','Preparing the hall…'],error:['無法啟動 WebGL 2，請開啟硬體加速並重新載入。','WebGL 2 unavailable. Enable graphics acceleration and reload.'],
  move:['移動','Move'],mouse:['點擊','Click'],release:['釋放滑鼠','Release mouse'],look:['環顧','Look'],seat:['坐下／起立','Sit / stand'],sit:['坐下','Sit'],stand:['起立','Stand'],hand:['舉手','Raise hand'],raised:['已舉手','Hand up'],skip:['跳過','Skip'],mute:['靜音','Mute'],sound:['開啟音效','Unmute'],
  touch:['左側搖桿移動　右側滑動環顧　點按按鈕互動','Move with the left stick · Drag right side to look · Tap buttons to interact'],
  welcome:['歡迎參加聚會','Welcome'],song1:['開場詩歌','Opening song'],prayer1:['開場禱告','Opening prayer'],talk:['公眾演講','Public talk'],study:['文章研讀','Study discussion'],song2:['結束詩歌','Closing song'],prayer2:['結束禱告','Closing prayer'],
  number:['示範曲目','Sample tune'],greeting:['招待員「晚安！請隨意找個位子坐。」','Attendant “Good evening! Take any open seat.”'],
  arrived:['準時抵達','Right on time'],pray:['讓我們靜下心來，感謝彼此的陪伴。','Let’s pause in gratitude for one another’s company.'],
  closing:['願我們把今晚的溫暖帶回家。','May we take tonight’s kindness home with us.'],
  topic:['示範講道：一個普通的主題','A perfectly ordinary topic'],
  points:['專心聆聽的藝術｜筆記本的妙用｜如何優雅地打哈欠','Listening well|The art of taking notes|A discreet yawn'],
  bored:['無聊指數','Boredom'],nap:['打了個瞌睡……還好沒打呼！','You nodded off… luckily, no snoring!'],
  cough:['咳咳……','Ahem…'],aside:['這裡的冷氣好強啊……','It’s chilly in here…'],aside2:['有人多帶一支筆嗎？','Anyone have a spare pen?'],
  q0:['第 1 段　提早出門，就有時間選位子。|你喜歡坐在哪裡？','§1  Arriving early gives us a choice of seats.|Where do you like to sit?'],
  q1:['第 2 段　寫筆記可以幫助我們專心。|你會記下什麼？','§2  Notes can help us focus.|What would you write down?'],
  q2:['第 3 段　小小的善意可以讓人安心。|怎樣歡迎新朋友？','§3  A small kindness puts people at ease.|How can we welcome someone?'],
  q3:['第 4 段　好的習慣來自日常練習。|明天想試試什麼？','§4  Habits take practice.|What will you try tomorrow?'],
  a0:['靠走道。|前排，這樣比較專心。|冷氣吹不到的地方！','On the aisle.|Up front so I can focus.|Anywhere out of the AC blast!'],
  a1:['重點。|一個可以實踐的想法。|先寫日期，至少有個開始。','The main point.|One thing I can put into practice.|The date. It’s a start.'],
  a2:['打個招呼。|介紹朋友給他們認識。|告訴他們哪裡有免費的水。','Say hello.|Introduce them to a friend.|Show them the free water.'],
  a3:['早起。|多聽聽別人的想法。|鬧鐘只按三次貪睡。','Get up early.|Listen more to others.|Hit snooze only three times.'],
  respond:['輪到你了！選擇你的回答','Your turn! Pick a comment'],thanks:['回答成功！','Commented!'],score:['得分','Score'],
  wait:['請在文章研讀時舉手','Raise your hand during the discussion'],once:['這題已回答，請等下一題','You’ve answered this one'],coming:['麥克風來了……','Mic on the way…'],
  near:['靠近空位就能坐下','Move closer to an empty chair'],prompt:['按 E 坐下','Press E to sit'],tap:['點按「坐下」入座','Tap Sit to take this seat'],
  end:['聚會結束','Meeting over'],hands:['舉手次數','Hands raised'],comments:['回答次數','Comments'],time:['參與時間','Time spent'],restart:['重新開始','Restart'],back:['回到主畫面','Back to title']
}
export let en=false
export const t=key=>strings[key][+en]
export function toggle(){en=!en;document.documentElement.lang=en?'en':'zh-Hant'}
