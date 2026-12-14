// Each pair is Traditional Chinese / English. Each opening choice leads to
// its own reply, then two possible ways to wrap up the conversation.
export const pair=(zh,en)=>({zh,en})
function tree(id,npcName,line,branches,endings){
  const nodes={start:{line,choices:[]}}
  for(const [text,reply,options] of branches){
    const next='reply'+nodes.start.choices.length
    nodes.start.choices.push({text,next})
    nodes[next]={line:reply,choices:options.map(i=>({text:endings[i][0],next:'end'+i}))}
  }
  endings.forEach(([,line,points],i)=>nodes['end'+i]={line,points})
  return {id,npcName,nodes}
}
const p=pair
export const dialogues={
  door:tree('door',p('招待員・阿誠','Cheng · Attendant'),
    p('晚安！第一次來嗎？有沒有什麼我能幫忙的？','Good evening! First time here? Need a hand?'),[
      [p('請問哪裡可以坐？','Where can I sit?'),p('空位都可以。前排的視野很好喔。','Any open seat. Great view from the front.'),[0,1]],
      [p('有比較涼的位子嗎？','Any cool spots?'),p('右邊的冷氣很強。你有帶外套嗎？','The AC on the right is fierce. Got a jacket?'),[1,0]],
      [p('我好像來太早了。','I think I’m early.'),p('剛剛好，還有時間認識新朋友。','Perfect timing. You can meet a few people.'),[0,2]]
    ],[
      [p('謝謝，我先跟大家打個招呼。','Thanks! I’ll say hello first.'),p('好啊，大家都很健談！','Great, they love a chat!'),3],
      [p('我選離冷氣最遠的地方。','I’ll sit as far from the AC as possible.'),p('內行的！左邊請。','A wise choice! Try the left.'),2],
      [p('那我晚點再進來好了。','Maybe I’ll come back later.'),p('啊……那我再歡迎你一次。','Oh… I’ll welcome you twice, then.'),-1]
    ]),
  parking:tree('parking',p('俊傑','Jay'),
    p('我繞了三圈才停好車。你呢？','It took three laps to park. How about you?'),[
      [p('我搭公車來的。','I took the bus.'),p('好主意！站牌離這裡遠嗎？','Good idea! Is the stop close?'),[0,1]],
      [p('我也繞了三圈！','Three laps here too!'),p('原來後面那台車是你！','So that was you behind me!'),[1,0]],
      [p('門口就有空位呀。','There’s a space out front.'),p('真的嗎？我停在兩條街外耶。','Really? I parked two blocks away.'),[0,2]]
    ],[
      [p('散會後一起走吧，順路。','Let’s walk together after. Same direction.'),p('好，有人作伴就不遠了。','Great! It feels closer with company.'),3],
      [p('下次組個健走隊吧。','Let’s start a walking club.'),p('我連隊名都想好了，找車位健走隊！','The Parking Space Pacers!'),2],
      [p('你要不要現在去移車？','Want to move your car now?'),p('呃，我還想準時入座。','Um, I’d like to sit down on time.'),-1]
    ]),
  food:tree('food',p('雅婷','Ting'),
    p('週末聚餐，我該帶什麼？','What should I bring to the potluck this weekend?'),[
      [p('你上次做的蘿蔔糕！','Your turnip cake!'),p('那得早起磨蘿蔔囉。','I’d have to get up early to grate all that radish.'),[0,1]],
      [p('切盤水果就好。','A fruit platter.'),p('我買了兩顆大西瓜，搬得動嗎？','I got two huge watermelons. Can we lift them?'),[0,1]],
      [p('全靠你的拿手菜了。','We’re counting on your specialty.'),p('我的拿手菜是打電話叫外送。','My specialty is calling for takeout.'),[1,2]]
    ],[
      [p('我去幫忙！','I’ll come help!'),p('太好了，我們一起準備。','Perfect, we’ll prep together.'),3],
      [p('我可以負責試吃。','I volunteer as taste tester.'),p('這個職位已經有五個人了！','Five people already have that job!'),2],
      [p('那我吃飽再去。','I’ll eat before I come.'),p('好吧……我還是會留一份給你。','Oh… I’ll still save you a plate.'),-1]
    ]),
  drawing:tree('drawing',p('佳蓉','Jo'),
    p('我家小朋友畫了全家福，你猜這個圓圓的是什麼？','My kid drew our family. Guess what the round shape is?'),[
      [p('是太陽嗎？','The sun?'),p('是阿公！他穿了黃色外套。','Grandpa! He had a yellow jacket on.'),[0,1]],
      [p('你們家的貓？','Your cat?'),p('答對了！牠的尾巴畫到下一張去了。','Yes! The tail goes onto the next page.'),[1,0]],
      [p('好像一顆肉丸。','A meatball?'),p('那是我……穿著羽絨衣。','That’s me… in my puffy coat.'),[0,2]]
    ],[
      [p('顏色好漂亮，幫我誇誇小畫家！','Lovely colors. Tell the artist I’m a fan!'),p('一定會，他會開心得睡不著。','I will! He’ll be too excited to sleep.'),3],
      [p('可以預約畫像嗎？','Can I commission a portrait?'),p('可以，他收兩塊餅乾。','Sure. He charges two cookies.'),2],
      [p('我還是看不出來。','I still can’t see it.'),p('嗯……我也猜了很久。','Well… it took me a while too.'),-1]
    ]),
  tablet:tree('tablet',p('小宇','Yu'),
    p('糟糕，平板只剩百分之三。','Oops. My tablet is down to three percent.'),[
      [p('我有行動電源。','I have a power bank.'),p('救星！只是我沒帶線。','My hero! Except I forgot my cable.'),[0,1]],
      [p('調暗一點試試？','Try turning the brightness down?'),p('已經暗到看見自己的倒影了。','It’s so dark I can see my reflection.'),[1,0]],
      [p('昨天沒充電嗎？','Didn’t you charge it last night?'),p('有插線，忘了插插頭。','I plugged the cable in. Just not into the wall.'),[0,2]]
    ],[
      [p('坐我旁邊，一起看吧。','Sit with me. We can share.'),p('謝謝！那我可以安心關機了。','Thanks! Now I can switch it off.'),3],
      [p('紙筆的電力比較持久。','Pen and paper last longer.'),p('還好我有一支滿電的鉛筆！','Good thing my pencil is fully charged!'),2],
      [p('還剩百分之二了。','Two percent now.'),p('謝謝你幫我倒數……','Thanks for the countdown…'),-1]
    ]),
  cold:tree('cold',p('林奶奶','Grandma Lin'),
    p('這裡的冷氣是不是又調低了？','Did someone turn the temperature down again?'),[
      [p('我也覺得冷。','I’m cold too.'),p('看吧，我都起雞皮疙瘩了。','See? I’ve got goosebumps.'),[0,1]],
      [p('剛從外面進來，還好耶。','Feels nice after being outside.'),p('等你坐十分鐘就知道了。','Just wait until you’ve sat for ten minutes.'),[1,0]],
      [p('我還在流汗。','I’m still sweating.'),p('真羨慕，我的手都冰了。','Lucky you. My hands are freezing.'),[0,2]]
    ],[
      [p('我陪你找個暖一點的位子。','Let’s find you a warmer seat.'),p('謝謝你，靠走道那邊好像不錯。','Thanks. That aisle looks promising.'),3],
      [p('下次帶暖暖包來交換。','Let’s trade hand warmers next time.'),p('好啊，我有一整盒！','Deal! I have a whole box.'),2],
      [p('多動一動就好了。','Just move around a bit.'),p('你是說在這裡做體操嗎？','Do you mean aerobics? Here?'),-1]
    ]),
  trip:tree('trip',p('志明','Ming'),
    p('剛從台南回來，猜猜我最想念什麼？','Just got back from Tainan. Guess what I miss most?'),[
      [p('牛肉湯？','Beef soup?'),p('對！我每天早上六點就去排隊。','Yes! I lined up at six every morning.'),[1,0]],
      [p('巷子裡的小店？','The little shops in the alleys?'),p('我迷路才找到最棒的那家。','I found the best one by getting lost.'),[0,1]],
      [p('飯店的床？','The hotel bed?'),p('哈哈，我都忙著吃，根本沒睡飽。','Ha! I was too busy eating to sleep.'),[0,2]]
    ],[
      [p('下次帶我去好嗎？','Will you take me next time?'),p('好，我來畫一張美食地圖！','Sure! I’ll draw a food map.'),3],
      [p('看來要帶兩個胃。','Sounds like I’ll need two stomachs.'),p('還要穿鬆緊帶的褲子！','And stretchy pants!'),2],
      [p('照片先不用給我看。','Spare me the photos.'),p('好吧，才兩百張而已……','Oh, okay. There were only two hundred…'),-1]
    ]),
  reading:tree('reading',p('美玲','May'),
    p('那個……你這週的閱讀進度如何？','So… how’s your reading going this week?'),[
      [p('差一點就讀完了。','Almost finished.'),p('我也差一點，差最後八頁。','Me too. Just eight pages to go.'),[0,1]],
      [p('我才剛翻開。','I just opened it.'),p('太好了，我們進度一樣。','Great, we’re on the same page.'),[1,0]],
      [p('我讀完兩遍了。','I read it twice.'),p('哇，有什麼祕訣嗎？','Wow. What’s your secret?'),[0,2]]
    ],[
      [p('每天讀一點，我們互相提醒吧。','A little every day. Let’s remind each other.'),p('好，明天早餐後開始！','Deal. Starting tomorrow after breakfast!'),3],
      [p('我最熟的是目錄。','I know the contents page by heart.'),p('我連頁碼都背起來了！','I even memorized the page numbers!'),2],
      [p('祕訣就是讀兩遍。','The secret is reading it twice.'),p('嗯，真是意想不到……','Well, who would’ve guessed…'),-1]
    ])
}
