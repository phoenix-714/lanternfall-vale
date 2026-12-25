// Postmarks belong to the five towers. Lit flags are the only save state needed.
'use strict';
function createLetters(towers,tr,towerName,gifts,post) {
  const notes=[
    ['To the keeper at the west shore',
      'The tide took our little boat out past the rocks. Then your light drew a gold thread across the water, all the way to the kitchen window. Soup is still warm.',
      '给西岸的守塔人',
      '潮水把小船推到了礁石外面。后来，你的灯在海上铺了一道金线，一直通到我家的厨房窗下。锅里的汤还热着。'],
    ['To the courier in the red scarf',
      'Here is the last envelope. We all signed it, even the kitten who left a muddy paw print. When you have twelve sparks, carry it to the Great Tree.',
      '给戴红围巾的信使',
      '这是最后一个信封。大家都签了名，连那只踩了泥的小猫也按了个爪印。等五座塔都亮了，带上十二颗星火，到巨树下拆开它吧。'],
    ['To the children of Pinefall',
      'I found your pinecones on the sill. I put one by each stair. When the tower lit up, all their little shadows turned into a forest.',
      '给松落林的孩子们',
      '我看见了你们放在窗台上的松果。我把它们一颗一颗摆上楼梯，灯一亮，墙上就长出了一片小森林。'],
    ['To the baker in the village',
      'The bread was still warm when it reached the snow line. I shared the heel with a little bird. At dusk it came back with a red berry for you.',
      '给村里的面包师',
      '面包送到雪线时还是暖的。我分了块面包边给一只小鸟。天快黑的时候，它衔来一颗红果子，说是送你的。'],
    ['To the keeper of the Great Tree',
      'Tonight I counted the lights below instead of the stars above. I left one blank space in my notebook for the lantern on its way home.',
      '给照料巨树的人',
      '今晚我没数天上的星星，改数山谷里的灯火。记事本上还空着一格，留给那盏正在回家的提灯。']
  ];
  const dialog=document.getElementById('letters');
  const stamps=dialog.querySelector('nav');
  const heading=dialog.querySelector('h2');
  const body=dialog.querySelector('p');
  let current=0;
  function reply(){
    current=5;
    heading.textContent=tr('For the one who always carries the letters','给那个总是替大家送信的你');
    const line=post.found?
      tr('We unfolded a letter with a tiny paw print. It fits inside your paw now.',
         '我们拆开了那封按着小爪印的信。现在，你的爪子已经能把它整个盖住了。'):
      tr('We used to stand you on a stool so you could reach the postbox.',
         '还记得吗？以前要搬来一张小木凳，你才够得到信箱。');
    const token=gifts.items[0].found&&gifts.items[1].found?
      tr('We saved a seat under the pinecone and the berry.','松果和红果子下面，给你留了个座位。'):
      gifts.items[0].found?tr('Your pinecone casts a little forest on the table.','你的松果在桌上投下一片小森林。'):
      gifts.items[1].found?tr('The baker tucked a red berry into your roll.','面包师把那颗红果子藏进了你的面包里。'):
      tr('The bread is warm.','面包还热着。');
    body.textContent=[line,token,tr('Tonight the last letter is yours. Come home. We left a light in every window.',
      '今晚，最后一封信寄给你。回家吧，每一扇窗都为你留着灯。')].join(tr(' ',''));
    for(const b of stamps.children)b.setAttribute('aria-pressed',String(b.value==='5'));
  }
  function show(i) {
    if(i===5){reply();return;}
    current=i;
    const note=notes[i];
    heading.textContent=towers[i].lit ? tr(note[0],note[2]) : towerName(towers[i].spot);
    body.textContent=towers[i].lit?tr(note[1],note[3]):
      tr('Light this tower to open the letter.','点亮这座灯塔，就能拆开这封信。');
    if(towers[i].lit&&i===2&&gifts.items[0].found)body.textContent+=tr(
      ' P.S. The smallest cone hangs in the Great Tree now. Even its shadow has a branch of its own.',
      ' 又记，最小的那枚松果已经挂在巨树上了。它的影子也有了自己的树枝。');
    if(towers[i].lit&&i===3&&gifts.items[1].found)body.textContent+=tr(
      ' P.S. I saw the berry on the Great Tree. Tomorrow I’ll bake an extra roll for our friend on the pass.',
      ' 又记，我在巨树上看见那颗红果子了。明天多烤一个小面包，给山岭上那位朋友。');
    if(towers[i].lit&&i===4&&post.found)body.textContent+=tr(
      ' In the old mail I found a drawing of a tiny orange paw. You once sent us a letter before you could write.',
      ' 那叠旧信里有一张橘色的小爪印。原来你还不会写字的时候，就给我们寄过信了。');
    for (const b of stamps.children) b.setAttribute('aria-pressed',String(+b.value===current));
  }
  function open(delivered) {
    dialog.hidden=false;
    stamps.replaceChildren();
    dialog.querySelector('h3').textContent=tr('Letters · Beacons lit','来信 · 已点亮灯塔')+' · '+towers.filter(t=>t.lit).length+' / 5';
    dialog.querySelector('#fold').textContent=tr('Fold away · Esc','收好信件 · Esc');
    for(const i of Vale.ROUTE_ORDER.slice(1)){
      const b=document.createElement('button');
      b.textContent=(towers[i].lit?'✉ ':'◇ ')+towerName(towers[i].spot);
      b.value=i;
      b.onclick=()=>show(i);
      stamps.appendChild(b);
    }
    if(delivered){
      const b=document.createElement('button');
      b.textContent=tr('✉ For you','✉ 给你的信');
      b.value=5;b.onclick=reply;stamps.appendChild(b);
    }
    show(current);
    dialog.querySelector('#fold').focus();
  }
  return {open,remember:i=>{current=i;},close:()=>{dialog.hidden=true;},visible:()=>!dialog.hidden};
}
