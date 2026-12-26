
    (function() {
        "use strict";
        console.log("Script Start");

        // Clear any previous room/chat data on reload to prevent auto-joining
        try {
            sessionStorage.removeItem('td_room');
            sessionStorage.removeItem('td_chat_history');
        } catch (e) {}

        const TRUTHS_EN = [
            "What's the most embarrassing thing you've ever done in public?","Have you ever lied to your best friend? What about?","What's the worst date you've ever been on?","What's a secret you've never told anyone?","Who in this room would you trust with your life?","What's the most illegal thing you've ever done?","Have you ever cheated on a test? How?","What's the biggest lie you've ever told?","What's the meanest thing you've ever said to someone?","Have you ever ghosted someone? Why?","What's your biggest fear in a relationship?","What's the most money you've ever found and kept?","Have you ever stolen anything? What?","What's a weird habit you have that nobody knows about?","What's the most awkward kiss you've ever had?","Have you ever fake-laughed at a joke?","What's the longest you've gone without showering?","What's the most childish thing you still do?","Have you ever creeped on someone's social media?","What's the worst advice you've ever given?","Have you ever pretended to like a gift?","What's something you're secretly proud of?","What's the most trouble you've ever been in at school/work?","Have you ever had a crush on a friend's partner?","What's the most boring thing about you?","Have you ever lied about your age?","What's the most embarrassing purchase you've made?","Have you ever eavesdropped on a conversation?","What's a fear you have that seems irrational?","What's the worst song you secretly love?","Have you ever regretted breaking up with someone?","What's the most useless talent you have?","Have you ever cried during a movie? Which one?","What's the most awkward thing you've said to a crush?","Have you ever made a fake social media account?","What's the biggest risk you've ever taken?","Have you ever hurt someone and not apologized?","What's a weird food combination you enjoy?","Have you ever stalked someone online?","What's the most expensive thing you've broken?","Have you ever cheated in a game?","What's the worst thing you've ever done for money?","Have you ever been jealous of a friend?","What's the most inappropriate thing you've laughed at?","Have you ever lied to get out of plans?","What's the worst haircut you've ever had?","Have you ever kissed someone and regretted it?","What's the most embarrassing nickname you've had?","Have you ever sent a text to the wrong person?","What's the most awkward family moment you've experienced?","Have you ever pretended to understand something you didn't?","What's the worst thing you've ever done while drunk?","Have you ever lied to a teacher or boss?","What's a guilty pleasure you have?","Have you ever been caught doing something you shouldn't?","What's the most embarrassing thing your parents have seen you do?","Have you ever had a dream that came true?","What's the worst thing you've ever eaten?","Have you ever lied about being sick?","What's the most impulsive thing you've ever done?","What's the worst thing you've ever done to a sibling?","Have you ever had a crush on a teacher?","What's the most embarrassing ringtone you've had?","Have you ever broken something and blamed someone else?","What's the worst thing you've ever said to a partner?","Have you ever shoplifted anything small?","What's the most childish thing you still get upset about?","Have you ever intentionally hurt someone's feelings?","What's the most embarrassing thing your pet has seen you do?","Have you ever been in a physical fight? What happened?","What's the weirdest thing you've ever collected?","Have you ever lied to get a job or promotion?","What's the worst thing you've ever done when angry?","Have you ever broken a promise? Which one?","What's the most embarrassing memory from high school?","Have you ever had a crush on a friend's ex?","What's the worst fashion choice you've ever made?","Have you ever cheated in a relationship?","What's the most scared you've ever been?","Have you ever pretended to know someone you didn't?","What's the worst thing you've ever done to a friend?","Have you ever lied to avoid a conflict?","What's the most embarrassing thing you've done for attention?","Have you ever gotten revenge on someone?","What's the worst thing you've ever smelled?","Have you ever had a nightmare that felt real?","What's the most boring movie you've ever watched fully?","Have you ever lied about your location?","What's the worst thing you've ever done at a party?","Have you ever been caught in a lie? What was it?","What's the most embarrassing thing you've ever worn?","Have you ever had a fake online identity?","What's the worst thing you've ever laughed at?","Have you ever ghosted someone you cared about?","What's the most embarrassing thing you've said to a waiter?","Have you ever lied to get out of a date?","What's the worst gift you've ever given?","Have you ever been jealous of a sibling?","What's the most embarrassing thing you've ever put online?","Have you ever pretended to be someone else?","What's the worst thing you've ever done to a parent?","Have you ever had a secret relationship?","What's the most embarrassing thing you've ever done on vacation?","Have you ever lied to impress someone?","What's the worst thing you've ever overheard?","Have you ever had a crush on a fictional character?","What's the most embarrassing thing you've ever bought?","Have you ever forgotten someone's name mid-conversation?","What's the worst thing you've ever done while driving?","Have you ever blamed a pet for something you did?","Have you ever faked a smile so well that even you believed it?","What is the most embarrassing thing you have done in front of a complete stranger?","Have you ever secretly hoped your friend would fail at something?","What is the worst lie you have ever told your parents?","Have you ever stalked someone online for more than three hours straight?","What is the most disgusting thing you have ever eaten and pretended to like?","Have you ever cheated in a board game and felt zero guilt?","What is the most selfish thing you have ever done in a relationship?","Have you ever ignored a message on purpose for days? Why?","What is the most cringey thing you have ever posted on social media?","Have you ever laughed at something tragic because you did not know how to react?","What is the worst financial decision you have ever made?","Have you ever lied about your age to get into somewhere or with someone?","What is the most awkward thing you have ever said to a waiter or cashier?","Have you ever broken something expensive and blamed it on someone else?","What is the most childish argument you have ever had as an adult?","Have you ever pretended to like a gift and then re-gifted it?","What is the worst thing you have ever done to get attention?","Have you ever eavesdropped on a conversation and got caught?","What is the most humiliating thing you have ever done while drunk?","Have you ever lied to your boss about being sick when you were perfectly fine?","What is the most bizarre food combination you secretly enjoy?","Have you ever had a crush on your best friend's ex?","What is the most illegal thing you have done and got away with?","Have you ever cried over a commercial or a stupid video?","What is the most awkward hug you have ever given or received?","Have you ever pretended to be busy to avoid talking to someone you know?","What is the worst advice you have ever followed?","Have you ever copied someone's homework or work and changed it slightly?","What is the most embarrassing ringtone you have ever had?","Have you ever accidentally sent a message to the wrong person? What did it say?","What is the most pathetic thing you have done for love or attention?","Have you ever lied about your location to avoid meeting someone?","What is the most overrated thing you pretended to love?","Have you ever been caught picking your nose in public?","What is the most regretful thing you have ever said to a partner?","Have you ever taken credit for someone else's idea at work or school?","What is the grossest habit you have that no one knows about?","Have you ever wished you were friends with a different group?","What is the most dangerous thing you have ever done for fun?","Have you ever lied about your salary or income to impress someone?","What is the most embarrassing thing your parents have seen you do?","Have you ever broken a promise and felt completely fine about it?","What is the worst outfit you have ever worn in public?","Have you ever stalked your ex online after a breakup?","What is the most cowardly thing you have ever done?","Have you ever lied to get out of a date or a plan?","What is the most annoying habit you have that you refuse to change?","Have you ever faked an orgasm? Be honest.","What is the most immature thing you still do at your age?","Have you ever blamed your pet for something you did?","What is the most painful thing you have ever laughed at?","Have you ever pretended to know someone you did not recognize?","What is the most useless talent you have that you are secretly proud of?","Have you ever cheated on a test and felt no remorse?","What is the most awkward family dinner moment you have experienced?","Have you ever hated someone for no logical reason?","What is the worst thing you have ever smelled and almost threw up from?","Have you ever hidden something from your partner for more than a year?","What is the most embarrassing thing you have ever bought at a store?","Have you ever gossiped about someone and then acted nice to their face?","What is the most reckless thing you have ever done with money?","Have you ever lied about your virginity or sexual history?","What is the most boring movie you have watched all the way through?","Have you ever pretended to be asleep to avoid a conversation?","What is the most awkward thing you have ever done on a first date?","Have you ever been jealous of a sibling or cousin?","What is the most pathetic excuse you have ever given?","Have you ever thrown something away and then secretly retrieved it?","What is the most humiliating thing you have ever done in school?","Have you ever fancied a teacher or a boss?","What is the worst thing you have ever done while driving?","Have you ever created a fake social media account to spy on someone?","What is the most embarrassing thing you have ever worn to a party?","Have you ever lied about your hobbies to seem more interesting?","What is the most violent thought you have ever had about someone?","Have you ever stolen something small and felt proud of it?","What is the most awkward silence you have ever experienced?","Have you ever pretended not to hear someone calling your name?","What is the worst gift you have ever given to someone?","Have you ever cried in a public place for a stupid reason?","What is the most ridiculous thing you have ever been afraid of?","Have you ever lied to a doctor about your symptoms?","What is the most embarrassing thing you have ever done in a hotel room?","Have you ever been caught dancing alone in your room?","What is the most hurtful thing you have ever said to your mother or father?","Have you ever faked being sick to skip an event?","What is the most reckless thing you have ever done on vacation?","Have you ever wished you were someone else for an entire day?","What is the most cringey old photo of you that still exists?","Have you ever lied about reading a book to impress someone?","What is the worst thing you have ever done to a roommate?","Have you ever secretly recorded someone without their knowledge?","What is the most awkward thing you have ever said to a crush?","Have you ever thrown a tantrum as an adult?","What is the most disgusting thing you have ever found in your food?","Have you ever lied about your weight or height?","What is the most embarrassing thing you have ever done in a gym?","Have you ever pretended to understand a joke you did not get?","What is the worst thing you have ever done out of pure boredom?","Have you ever stolen a moment of someone else's happiness on purpose?","What is the most awkward thing you have ever done in an elevator?","Have you ever blocked someone and then unblocked them to check on them?","What is the most shameful purchase you have ever made online?","Have you ever lied to your best friend about something huge?","What is the most fragile part of your ego that no one knows about?","Have you ever sabotaged someone's chance without them knowing?","What is the most disgusting noise you have ever made in public?","Have you ever wished you had a completely different name?","What is the worst thing you have ever done to get revenge?"
        ];

        const DARES_EN = [
            "Do your best impression of a celebrity for 30 seconds.","Speak in a British accent for the next 3 rounds.","Let someone draw a moustache on your face with a marker.","Do 20 push-ups right now.","Sing the chorus of your favorite song loudly.","Act like a chicken for 1 minute.","Call a friend and tell them you love them in a silly voice.","Do a dramatic reading of the last text you sent.","Imitate someone in the room (they choose who).","Do a handstand against the wall for 10 seconds.","Speak only in questions for the next 2 minutes.","Let someone give you a new hairstyle using water/gel.","Do your best robot dance for 30 seconds.","Read the last message in your inbox out loud.","Act like a waiter and serve drinks to everyone.","Do a cartwheel (or attempt one).","Talk with an accent of someone's choice for 3 minutes.","Let someone tickle you for 15 seconds (without reacting).","Do 10 squats while singing a song.","Imitate a famous person until someone guesses who.","Swap an item of clothing with someone for 2 rounds.","Do a dramatic monologue from a movie you love.","Eat a spoonful of something spicy/sour (if available).","Walk like a zombie for 1 minute.","Compliment everyone in the room individually.","Do the worm dance (or your best attempt).","Speak in a whisper for the next 5 minutes.","Act like a cat for 30 seconds.","Let someone blindfold you and lead you around.","Do a silly walk across the room and back.","Imitate a robot while answering the next question.","Let someone take a funny photo of you and post it.","Do 15 jumping jacks while counting backwards.","Act like a newscaster reporting on the current situation.","Let someone draw a unibrow on you.","Do your best opera singing for 20 seconds.","Talk only using song lyrics for 2 minutes.","Act like a monkey for 30 seconds.","Do a dramatic fake cry scene.","Let someone write a word on your forehead with marker.","Do a 30-second stand-up comedy routine.","Walk backwards for 2 minutes.","Imitate a sports commentator describing a mundane task.","Let someone give you a funny 'tattoo' with pen.","Do a headstand (or attempt).","Speak in a high-pitched voice for 3 minutes.","Act out a scene from your favorite movie (others guess).","Do 10 lunges while reciting the alphabet backwards.","Let someone draw a beard on you with marker.","Imitate a dinosaur for 30 seconds.","Do a dramatic reading of a grocery list (make it epic).","Act like you're on a reality TV show for 1 minute.","Let someone give you a new name and only respond to it.","Do a slow-motion walk across the room.","Imitate a famous actor's voice for 3 rounds.","Let someone tickle your feet for 10 seconds.","Do a 30-second interpretive dance.","Speak only in rhyme for the next 2 minutes.","Act like a magician performing a trick (with imaginary props).","Let someone apply lipstick or chapstick on you (if available).","Imitate a baby for 1 minute.","Do a dramatic reading of a social media post.","Act like a superhero (choose one) for 2 minutes.","Let someone give you a 'new identity' and act it out.","Do 20 sit-ups without stopping.","Speak like a pirate for 3 rounds.","Act out a commercial for a random object in the room.","Do a yoga pose and hold it for 30 seconds.","Imitate a cat (meowing and all) for 1 minute.","Let someone put makeup on you (if available).","Do a dramatic scene from a soap opera.","Talk in third person for 2 minutes.","Do 10 push-ups while spelling your name out loud.","Act like a robot that's out of battery.","Let someone draw something silly on your hand.","Do a 30-second dance to a song you don't know.","Imitate a fish out of water for 20 seconds.","Let someone record you saying something silly.","Do a slow-motion fight scene with an imaginary opponent.","Act like a grandparent for 2 minutes.","Let someone stack items on your head.","Do a dramatic slow walk while lip-syncing.","Imitate a dog (barking and all) for 1 minute.","Let someone decide your new 'signature walk'.","Do 15 jumping jacks while singing Happy Birthday.","Act like a mirror for someone (copy their movements).","Do a handstand against a wall for 15 seconds.","Let someone write a 'message' on your arm with marker.","Do a dramatic interpretation of the weather forecast.","Act like you're in a music video for 1 minute.","Imitate a llama for 30 seconds.","Let someone give you a 'motivational speech'.","Do a 30-second stand-up comedy routine about the room.","Act like a news reporter describing a mundane event.","Let someone make you a paper hat and wear it.","Do a slow-motion reenactment of a recent event.","Imitate a bird (cawing and all) for 30 seconds.","Let someone 'interview' you as a celebrity.","Do a dramatic reading of a text from your phone.","Act like a genie granting wishes for 2 minutes.","Let someone give you a new 'catchphrase' and use it.","Do 10 squats while reciting the alphabet.","Imitate a horse galloping across the room.","Let someone choose your 'voice' for 3 minutes.","Do a dramatic reenactment of your morning routine.","Act like a tourist in your own home for 2 minutes.","Let someone 'direct' you in a scene.","Do a 30-second silent film performance.","Imitate a cartoon character for 1 minute.","Let someone give you a 'new identity' (name and job)."
        ];

        const TRUTHS_AR = [
            "ما هو أكثر شيء محرج قمت به في مكان عام؟","هل سبق لك أن كذبت على صديقك المفضل؟ ماذا قلت؟","ما هو أسوأ موعد غرامي كنت فيه؟","ما هو السر الذي لم تخبره لأي شخص؟","من في هذه الغرفة تثق به بحياتك؟","ما هو أكثر شيء غير قانوني قمت به؟","هل سبق لك أن غششت في اختبار؟ كيف؟","ما هي أكبر كذبة قلتها في حياتك؟","ما هو أقسى شيء قلته لشخص ما؟","هل سبق لك أن تجاهلت شخصاً؟ لماذا؟","ما هو أكبر خوف لديك في العلاقات؟","ما هو أكبر مبلغ وجدته واحتفظت به؟","هل سبق لك أن سرقت شيئاً؟ ماذا؟","ما هي عادة غريبة لديك لا يعرفها أحد؟","ما هي أكثر قبلة محرجة كانت لديك؟","هل سبق لك أن ضحكت بشكل مزيف على نكتة؟","ما هي أطول مدة بدون استحمام؟","ما هو أكثر شيء طفولي لا تزال تفعله؟","هل سبق لك أن تجسست على حسابات شخص ما؟","ما هي أسوأ نصيحة قدمتها؟","هل سبق لك أن تظاهرت بإعجابك بهدية؟","ما هو الشيء الذي تفخر به سراً؟","ما هي أكبر مشكلة واجهتها في المدرسة أو العمل؟","هل سبق لك أن أعجبت بشريك صديقك؟","ما هو أكثر شيء ممل فيك؟","هل سبق لك أن كذبت بشأن عمرك؟","ما هو أكثر شيء محرج اشتريته؟","هل سبق لك أن تنصتت على محادثة؟","ما هو خوف لديك يبدو غير منطقي؟","ما هي أسوأ أغنية تحبها سراً؟","هل ندمت على إنهاء علاقة مع شخص؟","ما هي أكثر موهبة عديمة الفائدة لديك؟","هل بكيت أثناء مشاهدة فيلم؟ أي فيلم؟","ما هو أكثر شيء محرج قلته لشخص تعجب به؟","هل سبق لك أن أنشأت حساباً وهمياً؟","ما هي أكبر مخاطرة خضتها؟","هل سبق لك أن آذيت شخصاً ولم تعتذر؟","ما هي تركيبة طعام غريبة تحبها؟","هل سبق لك أن تتبعت شخصاً عبر الإنترنت؟","ما هو أغلى شيء كسرته؟","هل سبق لك أن غششت في لعبة؟","ما هو أسوأ شيء فعلته من أجل المال؟","هل شعرت بالغيرة من صديق؟","ما هو أكثر شيء غير لائق ضحكت عليه؟","هل كذبت للخروج من خطط؟","ما هي أسوأ قصة شعر كانت لديك؟","هل قبلت شخصاً وندمت على ذلك؟","ما هو أكثر لقب محرج كان لديك؟","هل أرسلت رسالة إلى شخص خطأ؟","ما هو أكثر موقف عائلي محرج مررت به؟","هل تظاهرت بفهم شيء لم تفهمه؟","ما هو أسوأ شيء فعلته وأنت ثمل؟","هل كذبت على معلم أو مدير؟","ما هي متعة مذنبة لديك؟","هل تم القبض عليك وأنت تفعل شيئاً ممنوعاً؟","ما هو أكثر شيء محرج رآه والداك تفعله؟","هل حلمت بحلم تحقق؟","ما هو أسوأ شيء أكلته؟","هل كذبت بشأن مرضك؟","ما هو أكثر شيء اندفاعي قمت به؟","ما هو أسوأ شيء فعلته لأخيك؟","هل أعجبت بمدرس؟","ما هي أكثر نغمة رنين محرجة كانت لديك؟","هل كسرت شيئاً وألقيت اللوم على شخص آخر؟","ما هو أسوأ شيء قلته لشريكك؟","هل سبق لك أن سرقت شيئاً صغيراً؟","ما هو أكثر شيء طفولي لا تزال تغضب منه؟","هل جرحت مشاعر شخص عن قصد؟","ما هو أكثر شيء محرج رآه حيوانك الأليف تفعله؟","هل خضت معركة جسدية؟ ماذا حدث؟","ما هو أغرب شيء جمعته؟","هل كذبت للحصول على وظيفة أو ترقية؟","ما هو أسوأ شيء فعلته وأنت غاضب؟","هل كسرت وعداً؟ أي وعد؟","ما هي أكثر ذكرى محرجة من المدرسة الثانوية؟","هل أعجبت بصديق سابق لصديقك؟","ما هو أسوأ اختيار للأزياء قمت به؟","هل غششت في علاقة؟","ما هو أكثر وقت شعرت فيه بالخوف؟","هل تظاهرت بمعرفة شخص لا تعرفه؟","ما هو أسوأ شيء فعلته لصديق؟","هل كذبت لتجنب صراع؟","هل سبق لك أن تظاهرت بأنك مشغول لترد على مكالمة وأنا واقف قبالك؟","ما هو أكثر شيء خبيث فعلته بحجة المزح؟","هل سبق لك أن تصنتت على مكالمة شخص بالصدق؟ ما الذي سمعته؟","ما هو أكثر شيء ندمت على قوله في لحظة غضب؟","هل سبق لك أن دفعت شخصاً تحت الحافلة مجازاً لتنقذ نفسك؟","ما هو أغرب مكان قبلت فيه؟","هل سبق لك أن تخليت عن صديق في وقت كان يحتاجك فيه؟ لماذا؟","ما هو أكثر شيء مقرف تفعله وحدك ولا تعترف به؟","هل سبق لك أن تمنيت لو أن شخصاً مقرباً منك اختفى من حياتك؟","ما هو أكثر شيء كذبت فيه على أهلك بشكل متكرر؟","هل سبق لك أن انتحلت شخصية أخرى في لعبة أو محادثة؟","ما هو أكثر مبلغ صرفته على شيء تافه وندمت عليه؟","هل سبق لك أن أكلت طعاماً سقط على الأرض وتظاهرت بأنه لم يحدث؟","ما هو أكثر شيء قمت بسرقته دون أن يكتشفك أحد؟","هل سبق لك أن كذبت في سيرتك الذاتية؟ ماذا قلت؟","ما هو أكثر عذر سخيف استخدمته لتتأخر؟","هل سبق لك أن تجسست على هاتف شريكك أو صديقك؟","ما هو أكثر شيء محرج كتبته ثم مسحته بسرعة؟","هل سبق لك أن ضحكت على شخص وقع ثم ساعدته وكأنك لم تضحك؟","ما هو أكثر شيء كرهت أن تعترف به لنفسك؟","هل سبق لك أن تمنيت فشل شخص قريب منك؟","ما هو أكثر شيء قمت به وأنت نائم أو شبه نائم؟","هل سبق لك أن تتبعت حساب شخص غريب على وسائل التواصل؟","ما هو أكثر لقب قلته لشخص في غيابه وتمنى لو لم تقله؟","هل سبق لك أن أرسلت صورة غير لائقة لشخص ثم ندمت؟","ما هو أكثر شيء خائف أن يعرفه شخص عنك؟","هل سبق لك أن اتفقت مع رأي وأنا في داخلك تعارضه تماماً؟","ما هو أكثر شيء مزيف في شخصيتك أمام الناس؟","هل سبق لك أن بكيت من فيلم إعلاني أو مشهد تافه؟","ما هو أكثر شيء فعلته بدافع الغيرة وأفسدته؟","هل سبق لك أن تظاهرت بأنك غني أو من طبقة أعلى؟","ما هو أكثر شيء حمقاء قمت به لإثارة إعجاب فتاة أو فتى؟","هل سبق لك أن هجرت حيواناً أليفاً أو أهملته؟","ما هو أكثر شيء حرقته أو كسرته غضباً؟","هل سبق لك أن أعجبت بوالد أو والدة صديقك؟","ما هو أكثر موقف محرج مررت به في مصعد؟","هل سبق لك أن شتمت أحداً في عقلك وابتسمت له بوجهه؟","ما هو أكثر شيء غير أخلاقي فعلته وكان ممتعاً؟","هل سبق لك أن تخليت عن حلم لأنك خفت من الفشل؟","ما هو أكثر شيء دمرته في علاقة بيديك؟","هل سبق لك أن غششت في امتحان ولم يكتشفوك؟ كيف؟","ما هو أكثر شيء تشتهي فعله ولكنك لن تعترف به أبداً؟","هل سبق لك أن ضربت شخصاً وأنت صغير؟ ماذا حدث؟","ما هو أكثر شيء طائش فعلته في المدرسة؟","هل سبق لك أن كتبت رسالة حب أو شعراً ولم ترسله؟","ما هو أكثر شيء ندمت على شرائه بسبب سعره؟","هل سبق لك أن كذبت على طبيب أو ممرض؟","ما هو أكثر شيء محرم أكلته وأنت صائم سراً؟","هل سبق لك أن اتصلت بشخص وأنت تريد غيره بالخطأ؟","ما هو أكثر شيء أخفيته عن شريك حياتك؟","هل سبق لك أن ضحكت في جنازة أو مناسبة حزينة؟","ما هو أكثر شيء أحرجك أمام جمع غفير؟","هل سبق لك أن تمنيت لو أنك لم تولد في عائلتك؟","ما هو أكثر شيء قمت به لإيذاء نفسك دون أن يشعر أحد؟","هل سبق لك أن نسيت اسم حبيب سابق أثناء حديثك عنه؟","ما هو أكثر شيء كرهت في شخص ثم أصبحت مثله؟","هل سبق لك أن سرقت فكرة من شخص وتفاخرت بها؟","ما هو أكثر شيء مزعج تفعله ولا تستطيع التوقف عنه؟","هل سبق لك أن تغيبت عن العمل أو المدرسة بحجة وهمية؟","ما هو أكثر شيء جعلت الآخرين يعتقدون أنه أسوأ مما هو؟","هل سبق لك أن تجاهلت مكالمات شخص لأنه يضايقك؟","ما هو أكثر شيء محرج حدث لك في حمام عمومي؟","هل سبق لك أن قبلت هدية من شخص وأنت لا تحبه؟","ما هو أكثر شيء فعله شريكك وجرحك ولم تخبره به؟","هل سبق لك أن خنت ثقة شخص بك؟ كيف؟","ما هو أكثر شيء تمنيت أن تنساه من ماضيك؟","هل سبق لك أن تفاخرت بشيء لم تفعله؟","ما هو أكثر شيء مقرف وجدته في طعامك وأكلت حوله؟","هل سبق لك أن تخيلت حياة كاملة مع شخص لا يعرفك؟","ما هو أكثر شيء غير عقلاني تفعله عند التوتر؟","هل سبق لك أن تجنبت شخصاً في الشارع لأنه محرج؟","ما هو أكثر شيء أضعت فيه وقتك دون فائدة؟","هل سبق لك أن تظاهرت بالنوم لتتجنب محادثة؟","ما هو أكثر شيء حقير قلته لأخيك أو أختك؟","هل سبق لك أن كذبت عن حالتك المادية؟","ما هو أكثر شيء خوفت من فعله ثم فعلته؟","هل سبق لك أن شتمت أحداً في التعليقات أو المباشر؟","ما هو أكثر شيء مثير للاشمئزاز لمسته دون قفازات؟","هل سبق لك أن نسبت نجاحاً لك هو ليس من عملك؟","ما هو أكثر شيء محرج قلته وأنا أعتقد أن الميكروفون مغلق؟","هل سبق لك أن جرحت شخصاً ثم ضحكت على جرحه؟","ما هو أكثر شيء غير قانوني فكرت فيه ولم تنفذه؟","هل سبق لك أن أعطيت نصيحة وأنت تعلم أنها سيئة؟","ما هو أكثر شيء تمنيت لو أن أحداً لم يره عنك؟","هل سبق لك أن تواصلت مع حبيب سابق وأنت في علاقة؟","ما هو أكثر شيء غبي فعلته لتراهن أو تتحدى؟","هل سبق لك أن نسيت عيد ميلاد شخص قريب وتظاهرت بالنسيان العمدي؟","ما هو أكثر شيء تركته يضيع لأنك كنت كسولاً؟","هل سبق لك أن أكلت بقايا طعام من سلة المهملات؟","ما هو أكثر شيء شعرت بالخزي منه بعد ممارسة الجنس؟","هل سبق لك أن خنت صديقاً في لعبة أو مسابقة؟","ما هو أكثر شيء محجب في شخصيتك يكشفه الغضب فقط؟","هل سبق لك أن تخيلت موت شخص لتريح نفسك منه؟","ما هو أكثر شيء حمقاء قلته وأنا أنظر في المرآة؟","هل سبق لك أن سرقت قلماً أو شيئاً من مكتب شخص؟","ما هو أكثر شيء ندمت عليه في ليلة رأس السنة؟","هل سبق لك أن ادعيت حب شيء فقط لإرضاء الطرف الآخر؟","ما هو أكثر شيء غير صحي تفعله بانتظام وتعرف أنه مضر؟","هل سبق لك أن لعبت دور الضحية وأنت المخطئ؟","ما هو أكثر شيء محرج حدث لك في طابور أو صف؟","هل سبق لك أن خنت شخصاً مع أقرب صديق له؟","ما هو أكثر شيء تقول لنفسك لن أفعله أبداً وتفعله دوماً؟","هل سبق لك أن دفعت شخصاً ليكره شخصاً آخر بسببك؟","ما هو أكثر شيء تافه خسرت من أجله صديقاً؟","هل سبق لك أن أعجبت بنفسك في المرآة أكثر من اللازم؟","ما هو أكثر شيء أخفته عن طبيب نفسي لو زرت واحداً؟","هل سبق لك أن بكيت من الألم الجسدي وتظاهرت أنه لا يؤلم؟","ما هو أكثر شيء غير مفهوم تفعله وأنت لوحدك تماماً؟","هل سبق لك أن تمنيت لو أنك شخص آخر ليوم واحد؟","ما هو أكثر شيء خسرته في الرهان؟","هل سبق لك أن نسيت كلمة مرور حساب مهم وتظاهرت بالاختراق؟"
        ];

        const DARES_AR = [
            "قم بتقليد شخص مشهور لمدة 30 ثانية.","تحدث بلكنة بريطانية للجولات الثلاث القادمة.","دع شخصاً يرسم شارباً على وجهك بقلم.","قم بـ 20 ضغطة عسكرية الآن.","غني بصوت عالٍ جوقة أغنيتك المفضلة.","تظاهر بأنك دجاجة لمدة دقيقة.","اتصل بصديق وأخبره أنك تحبه بصوت مضحك.","قم بقراءة درامية لآخر رسالة أرسلتها.","قم بتقليد شخص في الغرفة يختارون من.","قف على يديك لمدة 10 ثوانٍ.","تحدث فقط بالأسئلة للدقيقتين القادمتين.","دع شخصاً يمنحك تسريحة شعر جديدة باستخدام الماء أو الجيل.","ارقص رقصة الروبوت لأفضل ما لديك لمدة 30 ثانية.","اقرأ آخر رسالة في صندوق الوارد الخاص بك بصوت عالٍ.","تظاهر بأنك نادل وقدم المشروبات للجميع.","قف على يديك أو حاول.","تحدث بلكنة من اختيار شخص لمدة 3 دقائق.","دع شخصاً يدغدغك لمدة 15 ثانية دون رد فعل.","قم بـ 10 تمارين قرفصاء أثناء الغناء.","قم بتقليد شخص مشهور حتى يخمنه أحد.","تبادل قطعة ملابس مع شخص لمدة جولتين.","قدم مونولوج درامي من فيلم تحبه.","تناول ملعقة من شيء حار أو حامض إذا كان متوفراً.","امش مثل الزومبي لمدة دقيقة.","امدح كل شخص في الغرفة على حدة.","ارقص رقصة الدودة أو أفضل محاولة.","تحدث بصوت هامس للخمس دقائق القادمة.","تظاهر بأنك قط لمدة 30 ثانية.","دع شخصاً يعصب عينيك ويقودك.","قم بمشية مضحكة عبر الغرفة والعودة.","قم بتقليد روبوت أثناء الإجابة على السؤال التالي.","دع شخصاً يلتقط صورة مضحكة لك وينشرها.","قم بـ 15 قفزة أثناء العد التنازلي.","تظاهر بأنك مذيع أخبار يغطي الوضع الحالي.","دع شخصاً يرسم حاجباً واحداً لك.","قم بأفضل غناء أوبرا لمدة 20 ثانية.","تحدث فقط باستخدام كلمات الأغاني لمدة دقيقتين.","تظاهر بأنك قرد لمدة 30 ثانية.","قم بمشهد بكاء درامي مزيف.","دع شخصاً يكتب كلمة على جبهتك بقلم.","قم بروتين كوميدي لمدة 30 ثانية.","امش للخلف لمدة دقيقتين.","قم بتقليد معلق رياضي يصف مهمة عادية.","دع شخصاً يمنحك وشماً مضحكاً بقلم.","قم بالوقوف على رأسك أو حاول.","تحدث بصوت عالٍ لمدة 3 دقائق.","مثل مشهداً من فيلمك المفضل يخمن الآخرون.","قم بـ 10 اندفاعات أثناء ترديد الأبجدية بشكل عكسي.","دع شخصاً يرسم لحية لك بقلم.","قم بتقليد ديناصور لمدة 30 ثانية.","قم بقراءة درامية لقائمة البقالة اجعلها ملحمية.","تظاهر بأنك في برنامج تلفزيون واقعي لمدة دقيقة.","دع شخصاً يعطيك اسماً جديداً ولا تستجيب إلا له.","قم بمشية بطيئة الحركة عبر الغرفة.","قم بتقليد صوت ممثل مشهور لمدة 3 جولات.","دع شخصاً يدغدغ قدميك لمدة 10 ثوانٍ.","قم برقصة تفسيرية لمدة 30 ثانية.","تحدث فقط بالقافية للدقيقتين القادمتين.","تظاهر بأنك ساحر تؤدي خدعة بدعائم وهمية.","دع شخصاً يضع أحمر شفاه أو مرطب شفاه عليك إذا كان متوفراً.","قم بتقليد طفل لمدة دقيقة.","قم بقراءة درامية لمنشور على وسائل التواصل الاجتماعي.","تظاهر بأنك بطل خارق اختر واحداً لمدة دقيقتين.","دع شخصاً يمنحك هوية جديدة وقم بتمثيلها.","قم بـ 20 تمرين جلوس دون توقف.","تحدث مثل القراصنة لمدة 3 جولات.","قم بتمثيل إعلان لشيء عشوائي في الغرفة.","قم بوضعية يوجا واثبت عليها لمدة 30 ثانية.","قم بتقليد قط مواء وكل شيء لمدة دقيقة.","دع شخصاً يضع مكياجاً عليك إذا كان متوفراً.","قم بمشهد درامي من مسلسل.","تحدث بصيغة الغائب لمدة دقيقتين.","قم بـ 10 تمارين ضغط أثناء نطق اسمك بصوت عالٍ.","تظاهر بأنك روبوت نفدت بطاريته.","دع شخصاً يرسم شيئاً مضحكاً على يدك.","قم برقصة لمدة 30 ثانية على أغنية لا تعرفها.","قم بتقليد سمكة خارج الماء لمدة 20 ثانية.","دع شخصاً يسجلك وأنت تقول شيئاً مضحكاً.","قم بمشهد قتال بطيء الحركة مع خصم وهمي.","تظاهر بأنك جد أو جدة لمدة دقيقتين.","دع شخصاً يكوم أشياء على رأسك.","قم بمشية درامية بطيئة أثناء التزامن الشفوي.","قم بتقليد كلب نباح وكل شيء لمدة دقيقة.","دع شخصاً يقرر مشيتك المميزة الجديدة.","قم بـ 15 قفزة أثناء غناء أغنية عيد الميلاد.","تظاهر بأنك مرآة لشخص انسخ حركاته.","قم بالوقوف على يديك ضد الحائط لمدة 15 ثانية.","دع شخصاً يكتب رسالة على ذراعك بقلم.","قم بتفسير درامي لتوقعات الطقس.","تظاهر بأنك في فيديو موسيقي لمدة دقيقة.","قم بتقليد حيوان اللاما لمدة 30 ثانية.","دع شخصاً يلقي خطاباً تحفيزياً لك.","قم بروتين كوميدي لمدة 30 ثانية عن الغرفة.","تظاهر بأنك مراسل أخبار يصف حدثاً عادياً.","دع شخصاً يصنع لك قبعة ورقية وارتدها.","قم بإعادة تمثيل بطيئة الحركة لحدث حديث.","قم بتقليد طائر نعيق وكل شيء لمدة 30 ثانية.","دع شخصاً يقابلك كشخص مشهور.","قم بقراءة درامية لنص من هاتفك.","تظاهر بأنك جني يحقق الأمنيات لمدة دقيقتين.","دع شخصاً يمنحك عبارة مميزة جديدة واستخدمها.","قم بـ 10 تمارين قرفصاء أثناء ترديد الأبجدية.","قم بتقليد حصان يعدو عبر الغرفة.","دع شخصاً يختار صوتك لمدة 3 دقائق.","قم بإعادة تمثيل درامي لروتينك الصباحي.","تظاهر بأنك سائح في منزلك لمدة دقيقتين.","دع شخصاً يخرجك في مشهد.","قم بأداء فيلم صامت لمدة 30 ثانية.","قم بتقليد شخصية كرتونية لمدة دقيقة.","دع شخصاً يمنحك هوية جديدة اسم ومهنة."
        ];

        let currentLang = (() => { try { return localStorage.getItem('purr_lang') === 'ar' ? 'ar' : 'en'; } catch (e) { return 'en'; } })();
        let isMultiplayer = false;
        let truthHistory = [];
        let dareHistory = [];
        let totalUsed = 0;

        let truthPool = [...TRUTHS_AR].sort(() => Math.random() - 0.5);
        let darePool = [...DARES_AR].sort(() => Math.random() - 0.5);

        // DOM refs
        const promptText = document.getElementById('promptText');
        const typeBadge = document.getElementById('typeBadge');
        const promptNumber = document.getElementById('promptNumber');
        const counterDisplay = document.getElementById('counterDisplay');
        const promptCard = document.getElementById('promptCard');
        const titleMain = document.getElementById('titleMain');
        const subBadge = document.getElementById('subBadge');
        const truthBtn = document.getElementById('truthBtn');
        const dareBtn = document.getElementById('dareBtn');
        const randomBtn = document.getElementById('randomBtn');
        const resetBtn = document.getElementById('resetBtn');
        const langAr = document.getElementById('langAr');
        const langEn = document.getElementById('langEn');
        const mpSolo = document.getElementById('mpSolo');
        const mpMulti = document.getElementById('mpMulti');
        const mpSetup = document.getElementById('mpSetup');
        const chatPanel = document.getElementById('chatPanel');
        const nickInput = document.getElementById('nickInput');
        const roomInput = document.getElementById('roomInput');
        const connectBtn = document.getElementById('connectBtn');
        const leaveBtn = document.getElementById('leaveBtn');
        const mpInfo = document.getElementById('mpInfo');
        const chatMessages = document.getElementById('chatMessages');
        const chatInput = document.getElementById('chatInput');
        const chatSendBtn = document.getElementById('chatSendBtn');
        const chatHeader = document.getElementById('chatHeader');

        // Multiplayer State (Fresh session)
        let client = null;
        let nickname = '';
        let roomCode = '';
        let chatHistory = [];

        function updateCounter() {
            const total = truthHistory.length + dareHistory.length;
            counterDisplay.innerHTML = `<strong>${total}</strong> ${currentLang === 'ar' ? 'مستخدم' : 'used'} · ${truthHistory.length}${currentLang === 'ar' ? 'ح' : 'T'} ${dareHistory.length}${currentLang === 'ar' ? 'ج' : 'D'}`;
        }

        function displayPrompt(type, text, isRemote = false) {
            typeBadge.textContent = type.toUpperCase();
            promptText.innerHTML = text;
            promptNumber.textContent = `# ${totalUsed}`;
            const isTruth = type === 'الحقيقة' || type === 'Truth';
            promptCard.style.background = isTruth ? 'rgba(70, 60, 160, 0.25)' : 'rgba(160, 60, 100, 0.25)';
            setTimeout(() => promptCard.style.background = 'rgba(10, 8, 28, 0.6)', 180);
            
            if (!isRemote && isMultiplayer && client && client.connected) {
                client.publish(`td_room_${roomCode}/prompt`, JSON.stringify({ type, text }));
            }
        }

        function getNextTruth(isRemote = false) {
            if (truthPool.length === 0) truthPool = [...(currentLang === 'ar' ? TRUTHS_AR : TRUTHS_EN)].sort(() => Math.random() - 0.5);
            const prompt = truthPool.pop();
            if (!isRemote) { truthHistory.push(prompt); totalUsed++; updateCounter(); }
            displayPrompt(currentLang === 'ar' ? 'الحقيقة' : 'Truth', prompt, isRemote);
        }

        function getNextDare(isRemote = false) {
            if (darePool.length === 0) darePool = [...(currentLang === 'ar' ? DARES_AR : DARES_EN)].sort(() => Math.random() - 0.5);
            const prompt = darePool.pop();
            if (!isRemote) { dareHistory.push(prompt); totalUsed++; updateCounter(); }
            displayPrompt(currentLang === 'ar' ? 'الجرأة' : 'Dare', prompt, isRemote);
        }

        function showRandom() { Math.random() < 0.5 ? getNextTruth() : getNextDare(); }

        function resetHistory() {
            truthHistory = []; dareHistory = []; totalUsed = 0;
            truthPool = [...(currentLang === 'ar' ? TRUTHS_AR : TRUTHS_EN)].sort(() => Math.random() - 0.5);
            darePool = [...(currentLang === 'ar' ? DARES_AR : DARES_EN)].sort(() => Math.random() - 0.5);
            updateCounter();
            promptText.innerHTML = currentLang === 'ar' ? '✨ تم إعادة التعيين · جاهز للعب' : '✨ Reset · ready to play';
            typeBadge.textContent = currentLang === 'ar' ? '✦ إعادة تعيين' : '✦ reset';
            promptNumber.textContent = '# 0';
        }

        function switchLanguage(lang) {
            currentLang = lang;
            try { localStorage.setItem('purr_lang', lang); } catch (e) { }
            document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
            document.body.className = lang === 'ar' ? 'lang-ar' : 'lang-en';
            langAr.classList.toggle('active', lang === 'ar');
            langEn.classList.toggle('active', lang === 'en');
            
            if (lang === 'ar') {
                titleMain.textContent = '⚡ الحقيقة · الجرأة'; 
                subBadge.textContent = '🔥 300+ سؤال · جماعي';
                truthBtn.innerHTML = '🔮 الحقيقة'; 
                dareBtn.innerHTML = '⚡ الجرأة'; 
                randomBtn.innerHTML = '🎲 عشوائي';
                resetBtn.textContent = '⟳ إعادة تعيين'; 
                typeBadge.textContent = '✦ جاهز';
                promptText.innerHTML = 'اختر <strong style="color:#f5c542;">الحقيقة</strong> أو <strong style="color:#ff8a9e;">الجرأة</strong>';
                mpSolo.innerHTML = '👤 فردي';
                mpMulti.innerHTML = '👥 جماعي';
                connectBtn.textContent = 'اتصال';
                leaveBtn.textContent = 'مغادرة';
                chatHeader.textContent = '💬 دردشة الغرفة';
                chatInput.placeholder = 'اكتب رسالة...';
                chatSendBtn.textContent = 'إرسال';
                nickInput.placeholder = 'اسمك المستعار';
                roomInput.placeholder = 'رمز الغرفة';
                mpInfo.innerHTML = 'أدخل اسمك ورمز غرفة (أو اترك الرمز فارغًا لإنشاء غرفة جديدة).';
            } else {
                titleMain.textContent = '⚡ TRUTH · DARE'; 
                subBadge.textContent = '🔥 300+ prompts · Multiplayer';
                truthBtn.innerHTML = '🔮 Truth'; 
                dareBtn.innerHTML = '⚡ Dare'; 
                randomBtn.innerHTML = '🎲 Random';
                resetBtn.textContent = '⟳ reset'; 
                typeBadge.textContent = '✦ ready';
                promptText.innerHTML = 'Tap <strong style="color:#f5c542;">Truth</strong> or <strong style="color:#ff8a9e;">Dare</strong>';
                mpSolo.innerHTML = '👤 Solo';
                mpMulti.innerHTML = '👥 Multiplayer';
                connectBtn.textContent = 'Connect';
                leaveBtn.textContent = 'Leave';
                chatHeader.textContent = '💬 Room Chat';
                chatInput.placeholder = 'Type a message...';
                chatSendBtn.textContent = 'Send';
                nickInput.placeholder = 'Your Nickname';
                roomInput.placeholder = 'Room Code';
                mpInfo.innerHTML = 'Enter your name and room code (or leave blank to create a new room).';
            }
            truthPool = [...(lang === 'ar' ? TRUTHS_AR : TRUTHS_EN)].sort(() => Math.random() - 0.5);
            darePool = [...(lang === 'ar' ? DARES_AR : DARES_EN)].sort(() => Math.random() - 0.5);
            truthHistory = []; dareHistory = []; updateCounter();
        }

        function toggleMultiplayer(enable) {
            isMultiplayer = enable;
            mpSetup.classList.toggle('active', enable);
            chatPanel.classList.toggle('active', enable);
            mpSolo.classList.toggle('active', !enable);
            mpMulti.classList.toggle('active', enable);
            
            if (!enable && client) {
                leaveRoom(false); 
            }
        }

        function connectMQTT() {
            if (typeof mqtt === 'undefined') {
                mpInfo.innerHTML = currentLang === 'ar' ? "مكتبة الاتصال غير محملة. تأكد من الإنترنت." : "Connection library failed to load. Check internet.";
                mpInfo.classList.add('err');
                return;
            }

            nickname = nickInput.value.trim() || ('Player' + Math.floor(Math.random() * 1000));
            roomCode = roomInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
            if (!roomCode) roomCode = 'ROOM' + Math.floor(Math.random() * 9000 + 1000);
            
            nickInput.value = nickname; roomInput.value = roomCode;
            mpInfo.innerHTML = currentLang === 'ar' ? `جاري الاتصال بالغرفة <b>${roomCode}</b>...` : `Connecting to room <b>${roomCode}</b>...`;
            mpInfo.classList.remove('err');
            
            try {
                client = mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
                    clientId: 'td_' + Math.random().toString(16).slice(3), clean: true, connectTimeout: 5000
                });

                client.on('connect', () => {
                    mpInfo.innerHTML = currentLang === 'ar' ? `متصل بالغرفة <b>${roomCode}</b>! شارك الرمز. (Share: ${roomCode})` : `Connected to room <b>${roomCode}</b>! Share the code.`;
                    mpInfo.classList.remove('err');
                    client.subscribe(`td_room_${roomCode}/chat`);
                    client.subscribe(`td_room_${roomCode}/prompt`);
                    chatMessages.innerHTML = ''; 
                    
                    const joinText = currentLang === 'ar' ? `${nickname} انضم للغرفة!` : `${nickname} joined the room!`;
                    addChatMessage('System', joinText, true);
                    client.publish(`td_room_${roomCode}/chat`, JSON.stringify({ user: 'System', text: nickname, action: 'join' }));
                    
                    connectBtn.style.display = 'none';
                    leaveBtn.style.display = 'inline-block';
                    nickInput.disabled = true;
                    roomInput.disabled = true;
                });

                client.on('message', (topic, message) => {
                    try {
                        const data = JSON.parse(message.toString());
                        if (topic.endsWith('/chat')) {
                            if (data.user !== nickname) {
                                if (data.user === 'System') {
                                    let text = data.text;
                                    if (data.action === 'join') text = currentLang === 'ar' ? `${data.text} انضم للغرفة!` : `${data.text} joined!`;
                                    addChatMessage('System', text, false, true);
                                } else addChatMessage(data.user, data.text, false);
                            }
                        } else if (topic.endsWith('/prompt')) {
                            const isTruth = data.type === 'الحقيقة' || data.type === 'Truth';
                            if (isTruth) getNextTruth(true); else getNextDare(true);
                        }
                    } catch (e) { console.error("Parse error:", e); }
                });

                client.on('error', (err) => {
                    mpInfo.innerHTML = currentLang === 'ar' ? `خطأ في الاتصال. تأكد من الإنترنت.` : `Connection error. Check internet.`;
                    mpInfo.classList.add('err');
                });

                client.on('close', () => {
                    if (isMultiplayer && client && !client.connected) {
                        mpInfo.innerHTML = currentLang === 'ar' ? "انقطع الاتصال. تحقق من الشبكة." : "Disconnected. Check network.";
                        mpInfo.classList.add('err');
                        connectBtn.style.display = 'inline-block';
                        leaveBtn.style.display = 'none';
                        nickInput.disabled = false;
                        roomInput.disabled = false;
                    }
                });
            } catch (e) {
                mpInfo.innerHTML = currentLang === 'ar' ? "فشل تهيئة الاتصال." : "Failed to init connection.";
                mpInfo.classList.add('err');
                console.error(e);
            }
        }

        function leaveRoom(resetUI = true) {
            if (client) {
                try { client.end(true); } catch(e){}
                client = null;
            }
            try {
                sessionStorage.removeItem('td_room');
                sessionStorage.removeItem('td_chat_history');
            } catch(e) {}
            
            chatHistory = [];
            chatMessages.innerHTML = '';
            roomInput.value = '';
            
            if (resetUI) {
                connectBtn.style.display = 'inline-block';
                leaveBtn.style.display = 'none';
                nickInput.disabled = false;
                roomInput.disabled = false;
                mpInfo.innerHTML = currentLang === 'ar' ? "غادرت الغرفة. أدخل رمزاً جديداً للاتصال." : "Left the room. Enter a new code to connect.";
                mpInfo.classList.remove('err');
            }
        }

        function sendChat() {
            const text = chatInput.value.trim();
            if (!text || !client || !client.connected) return;
            client.publish(`td_room_${roomCode}/chat`, JSON.stringify({ user: nickname, text: text }));
            addChatMessage(nickname, text, true);
            chatInput.value = '';
        }

        function addChatMessage(user, text, isMe, isSystem = false) {
            chatHistory.push({ user, text, system: isSystem });
            try { sessionStorage.setItem('td_chat_history', JSON.stringify(chatHistory)); } catch(e) {}
            renderChatMessage(user, text, isMe, isSystem);
        }

        function renderChatMessage(user, text, isMe, isSystem) {
            const div = document.createElement('div');
            if (isSystem) { div.className = 'chat-msg system'; div.textContent = text; }
            else { div.className = isMe ? 'chat-msg me' : 'chat-msg other'; div.innerHTML = `<span class="nick">${user}</span>${text}`; }
            chatMessages.appendChild(div);
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }

        // Event Listeners
        truthBtn.addEventListener('click', () => getNextTruth());
        dareBtn.addEventListener('click', () => getNextDare());
        randomBtn.addEventListener('click', showRandom);
        resetBtn.addEventListener('click', resetHistory);
        langAr.addEventListener('click', () => switchLanguage('ar'));
        langEn.addEventListener('click', () => switchLanguage('en'));
        mpSolo.addEventListener('click', () => toggleMultiplayer(false));
        mpMulti.addEventListener('click', () => toggleMultiplayer(true));
        connectBtn.addEventListener('click', connectMQTT);
        leaveBtn.addEventListener('click', () => leaveRoom(true));
        chatSendBtn.addEventListener('click', sendChat);
        
        chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendChat(); });
        [nickInput, roomInput].forEach(input => {
            input.addEventListener('keypress', (e) => { if (e.key === 'Enter') connectMQTT(); });
        });

        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT') return;
            if (e.key === 't' || e.key === 'T') getNextTruth();
            else if (e.key === 'd' || e.key === 'D') getNextDare();
            else if (e.key === 'r' || e.key === 'R') showRandom();
        });

        // Init
        switchLanguage((() => { try { return localStorage.getItem('purr_lang') === 'ar' ? 'ar' : 'en'; } catch (e) { return 'en'; } })());
        updateCounter();
        console.log("Game Ready!");
    })();
