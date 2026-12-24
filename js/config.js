/* ==========================================================================
   ✦ EDIT ME ✦
   Everything personal lives in this one file. Fill it in and the whole
   site updates — you shouldn't need to touch the other files for content.
   ========================================================================== */

window.SITE = {
  // her name / nickname (shows huge in the hero + on top of the bouquet)
  herName: "Sophia",

  // your name (footer + letter signature fallback)
  yourName: "Red Ivan Clay",

  // the day you got together, YYYY-MM-DD. powers the "days of us" counter.
  // set to "" to hide the counter.
  startDate: "2024-01-01",

  tagline: "a lil website i made just for u",

  // the scrolling banner under the hero
  marquee: [
    "xoxo",
    "ur my fav person",
    "4ever & always",
    "certified cutie",
    "best gf on the whole internet",
    "143",
  ],

  /* ------------------------------------------------------------------------
     MEMORIES
     drop photos into  assets/photos/  and point `photo` at them.
     any missing photo shows a cute placeholder, so nothing breaks.
     ------------------------------------------------------------------------ */
  // ✏️ EDIT HERE: change each title: "..." and caption: "..." (keep the quotes)
  // photo or video, + optional pos (which part stays in the square crop)
  memories: [
    { photo: "assets/photos/p1.jpeg", pos: "50% 40%", title: "Spider-Punk !!", date: "", caption: "Awww u got what you wanted :((" },
    { photo: "assets/photos/p2.jpeg", pos: "50% 59%", title: "Cutie Patootie", date: "", caption: "Look at this cutie heh" },
    { photo: "assets/photos/p3.jpeg", pos: "50% 22%", title: "Spider Anne", date: "", caption: "Brand New Day Aura" },
    { photo: "assets/photos/p4.jpeg", pos: "50% 26%", title: "17th Birthday", date: "", caption: "Can't we be seventeen !!" },
    { photo: "assets/photos/p5.jpeg", pos: "50% 29%", title: "so sexy", date: "", caption: "I love this so much ugh" },
    { photo: "assets/photos/p6.jpeg", pos: "50% 25%", title: "Mr Kent & Ms Lane", date: "", caption: "That's my superhero" },
    { photo: "assets/photos/p7.jpeg", pos: "50% 15%", title: "Sneaking Out", date: "", caption: "lil rascal came to see meh" },
    { photo: "assets/photos/p8.jpeg", pos: "50% 15%", title: "Gorgeous", date: "", caption: "Absolutely stunning." },
    { photo: "assets/photos/p9.jpeg", pos: "50% 24%", title: "Coffee Girl", date: "", caption: "So lucky with your triple shot iced shaken white mocha." },
    { video: "assets/photos/v1.mp4", title: "My Veronica Saywer", date: "", caption: "alpha sigma, skibidi toilet" },
  ],

  /* ------------------------------------------------------------------------
     PLAYLIST
     put mp3s in  assets/music/  and set `src`. `link` is optional
     (spotify / youtube / apple music) and shows an "open ↗" button.
     ------------------------------------------------------------------------ */
  playlist: {
    tracks: [
      { title: "True (2003 Remaster)", artist: "Spandau Ballet", src: "assets/music/true.mp3", note: "", link: "" },
      { title: "How Deep Is Your Love", artist: "Bee Gees", src: "assets/music/how-deep-is-your-love.mp3", note: "", link: "" },
      { title: "Can't Take My Eyes Off You", artist: "Frankie Valli", src: "assets/music/cant-take-my-eyes-off-you.mp3", note: "", link: "" },
      { title: "Must Be Love", artist: "Laufey", src: "assets/music/must-be-love.mp3", note: "", link: "" },
      { title: "Strangers In The Night", artist: "Frank Sinatra", src: "assets/music/strangers-in-the-night.mp3", note: "", link: "" },
    ],
    // optional: paste a spotify playlist link and it embeds under the player.
    // e.g. "https://open.spotify.com/playlist/xxxxxxxx"
    spotify: "",
  },

  /* ------------------------------------------------------------------------
     LETTER — every item in `paragraphs` is one paragraph.
     ------------------------------------------------------------------------ */
  letter: {
    greeting: "Dear Sophia Anne,",
    paragraphs: [
      "Merry Christmas to my one and only best friend in the entire world and the love of my life. I'm sorry I couldn't write you a proper letter, and I do apologize for making you sad at night. So, I made this (with the help of best friend) for you since I like coding <:",
      "I can't believe we're spending Christmas together. I'm actually so happy. I'm always going to love you so much and always support you no matter what. I hope you can still love me even though I always give you a hard time. I cherish your words, and I do appreciate it when you call me out.",
      "I love you, Sophia. I always will. Thank you for coming into my life and for being the sole reason I am who I am today. I pray you have good health, as well as your dogs, Sparky and Skyy, and our many, many children: Dio, Giorno, Narancia, Jolyne, Diavolo, and Bucciarati. When I give you your gift, I hope you name them well !",
      "If you haven't thought of a name yet, here's a few I recommend:\n- Father Pucci\n- Voldemort\n- Saitama\n- Seymour",
      "Feel free to choose !! Hehehe.",
      "Merry Christmas and Happy New Year to you, my Iron Anne.\nMany more to come !!!",
    ],
    closing: "- Love,",
    signature: "Yamzilla",
  },

  /* ------------------------------------------------------------------------
     GALAXY TIMELINE — the frames along the line in "our galaxy", in order:
     the first entry is 01 (where it started), the last is the newest.
       date:   shows under the frame + in the popup   e.g. "jan 2024"
       title:  big title above the letter
       frame:  heart | polaroid | photobooth | star | mirror | cd | tv
       image:  "assets/photos/something.jpg"
       letter: the letter for that moment (leave a blank line between paragraphs)
     add or remove entries to change how many frames there are.
     ------------------------------------------------------------------------ */
  galaxy: [
    { date: "", title: "Bestfriends", frame: "heart", image: "assets/photos/1.jpeg", letter: "When we were just two best friends getting to know each other, who would eventually fall in love !\n\nYk, sometimes I wish I could go back to this time so I could relive it all over again with you." },
    { date: "", title: "Newly Loved", frame: "photobooth", image: "assets/photos/2.jpeg", letter: "Ouhh shii, I confessed and we started loving each other !! No more secrets hehehe\n\nWe were so nervous back then, and it's our first photobooth together !! Yay, I love you" },
    { date: "", title: "First Con Together", frame: "star", image: "assets/photos/3.jpeg", letter: "This one I will always remember. I was BEGGING my mom to take me to World Trade Center so I could see you. I can't believe it worked, and I was so happy seeing your beautiful face again." },
    { date: "", title: "We're Official !", frame: "mirror", image: "assets/photos/4.jpeg", letter: "Oh, July 31st. The day we watched Spider-Man: Brand New Day, our first date, and the day we actually became official. You really are my soulmate, my Iron Anne." },
    { date: "", title: "MEFCC COMICCON", frame: "cd", image: "assets/photos/5.jpeg", letter: "You don't know how many times I dream about this day. It was so fun with you, and I would do it a hundred times again. Let's go Comiccon 2027 !!" },
    { date: "", title: "My Lois Lane", frame: "tv", image: "assets/photos/6.jpeg", letter: "You really are my Lois Lane :( I love you so much." },
    { date: "", title: "Now !", frame: "heart", image: "assets/photos/7.jpeg", letter: "And now we're here ! I'm so thankful for you, and I will always express that. Although we have our own setbacks and our own faults with eo, I wouldn't wanna have that with anyone else but you. I will continue loving you to the fullest and become your husband and best friend in the future. I love you 3000, Iron Anne !!" },
  ],

  /* ------------------------------------------------------------------------
     BOUQUET — bouquet.py's wrap, filled with purple flowers + purple hibiscus
     ------------------------------------------------------------------------ */
  /* ------------------------------------------------------------------------
     WANDA + VISION — the pixel buddies from the countdown, floating around.
     click one and they say a line. lines are picked from the part of the page
     she's looking at (galaxy / desk / star / bouquet), or "any".
     {name} becomes her name. "together" = what they say when they meet up.
     set show: false to hide them.
     ------------------------------------------------------------------------ */
  duo: {
    show: true,
    hello: "Merry Christmas, {name}! Click us, we talk.",
    wanda: {
      any: [
        "Merry Christmas, {name}! I didn't hex a single thing on this website. ...Okay, maybe the sparkles.",
        "He made this whole place for you. No magic involved. I checked.",
        "Purple everywhere. Somebody knows your favourite colour.",
        "I bent reality once for the man I love. Looks like someone bent a whole website for you.",
        "Don't mind me. Just floating. Very normal Christmas behaviour.",
        "Sparky and Skyy would chase me all over this page. I'd let them.",
        "Six kids?? Dio, Giorno, Narancia, Jolyne, Diavolo AND Bucciarati? And I thought twins were a handful.",
        "Iron Anne. Strong name. I'd hate to be on your bad side.",
        "Vision keeps saying this website is 'well structured'. That's his way of saying he loves it.",
        "Some magic doesn't need a spell. Somebody just has to really, really love you.",
      ],
      galaxy: [
        "Seven little frames, seven chapters. Click one, it's your story.",
        "Follow the dotted line from 01. Trust me, it goes somewhere good.",
        "I've seen a lot of universes. This one's my favourite. It's purple.",
      ],
      desk: [
        "The little iPod has your songs on it. Press play and I'll dance.",
        "There's a letter in that envelope. Go on. I'll pretend I'm not reading over your shoulder.",
        "Polaroids! I love a memory you can hold.",
      ],
      star: [
        "See those little flowers? Tap them. Then again. And again. Trust me.",
        "I know what's inside those flowers. My lips are sealed. Mostly.",
      ],
      bouquet: [
        "Flowers that never wilt. Even I can't pull that off.",
        "Purple hibiscus. He knew. Of course he knew.",
      ],
    },
    vision: {
      any: [
        "Good evening, {name}. I was asked to supervise. I am mostly admiring the decorations.",
        "This entire website was written in code. As was I. We have a great deal in common.",
        "I ran the numbers. You are the most loved person on this page. By a considerable margin.",
        "Yamzilla asked me to wish you a Merry Christmas. Merry Christmas. The second one is from me.",
        "I do not need to sleep. So I will keep watch over this page all night.",
        "I knitted Wanda a scarf. It is very red. Most of my things are.",
        "I am told the correct response to a gift is 'you shouldn't have'. In this case, he absolutely should have.",
        "I tried to phase through the gift box. Apparently one is meant to open it.",
        "Love is a curious thing. Very difficult to calculate. Very easy to recognise.",
      ],
      galaxy: [
        "I have mapped this galaxy. Every star on the path leads to you.",
        "There are more chapters to come. I have checked. 'To be continued' is very promising.",
        "Each frame is a memory. I find the photobooth one particularly well made.",
      ],
      desk: [
        "I attempted to open the envelope. It is not addressed to me. I put it back.",
        "The playlist begins with 'True'. I find that very fitting.",
        "Those frames are memories. I keep mine in a stone. Yours look much nicer.",
      ],
      star: [
        "The flowers require several taps. I counted. I will not spoil the number.",
        "Statistically, something wonderful happens if you keep tapping those flowers.",
      ],
      bouquet: [
        "A bouquet that spins forever. I could watch it for hours. I may.",
        "I counted the flowers. Then I lost count. That has never happened to me before.",
      ],
    },
    together: [
      ["Found you ♡", "You always do."],
      ["Merry Christmas, my love.", "Merry Christmas, Wanda."],
      ["Dance with me?", "I have been practising."],
      ["I love you.", "I love you too. Always."],
      ["Look at them. Aren't they cute?", "Almost as cute as us."],
    ],
  },

  /* ------------------------------------------------------------------------
     SURPRISE — the star that hides the bouquet. each tap shows the next line;
     the tap after the last line makes it burst and the bouquet blooms out.
     ------------------------------------------------------------------------ */
  surprise: ["tap it again", "again", "again!", "again!!", "one more time ♡"],

  /* ------------------------------------------------------------------------
     PEEK — the Sylvanian babies peeking in from the screen edges
     ------------------------------------------------------------------------ */
  peek: {
    show: true,
    every: 3,     // seconds between peeks (a little random on top)
    stay: 2.2,    // seconds each one stays out
    images: ["assets/peek/panda.png", "assets/peek/mouse.png"],
  },

  bouquet: {
    note: "Merry Christmas !! I love you 3000",   // the little message under the bouquet
   
    sway: false,  // false = full 360° spin (like bouquet.py). true = rocks gently around the front
    spin: 0.55,   // motion speed
    tilt: 0.30,   // camera tilt (higher = looking down into it more)
    lean: 0.0,    // tip the bouquet sideways (0 = upright)
    intro: true,  // flowers bloom in one by one the first time it's seen
    size: 1.2,    // how big the bouquet is: 1 = old size (80% of the screen tall), 1.2 = almost full screen
  },
};
