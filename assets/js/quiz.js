
/* =========================================================
   MARO Smart Sign Glove
   Interactive Scientific Quiz
   Hardware: Arduino Uno Rev3
   Sensors: 5 Flex Sensors
   Resistors: 5 x 10K Ohm
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  /* =========================================================
     Quiz Questions
     ========================================================= */

  const questions = [
    {
      q: 'ما المتحكم الرئيسي المستخدم في مشروع MARO Smart Sign Glove؟',
      a: [
        'Arduino Uno Rev3',
        'ESP32-WROOM-32',
        'Raspberry Pi',
        'STM32'
      ],
      c: 0,
      e: 'يعتمد التصميم الحالي على Arduino Uno Rev3 لمعالجة قراءات الحساسات والتحكم في النظام.'
    },

    {
      q: 'كم عدد حساسات الانحناء Flex Sensors المستخدمة في القفاز؟',
      a: [
        'حساس واحد',
        'ثلاثة حساسات',
        'خمسة حساسات',
        'عشرة حساسات'
      ],
      c: 2,
      e: 'يستخدم القفاز خمسة حساسات انحناء، بحيث يتم تخصيص حساس لكل إصبع.'
    },

    {
      q: 'ما وظيفة حساسات Flex Sensors؟',
      a: [
        'قياس درجة الحرارة',
        'استشعار انحناء الأصابع',
        'تشغيل الملفات الصوتية',
        'قياس سرعة الإنترنت'
      ],
      c: 1,
      e: 'تتغير المقاومة الكهربائية لحساس الانحناء عند ثنيه، ويمكن قياس هذا التغير باستخدام دائرة مقسم الجهد.'
    },

    {
      q: 'ما قيمة المقاومات المستخدمة مع حساسات الانحناء في التصميم الحالي؟',
      a: [
        '100 أوم',
        '1 كيلو أوم',
        '10 كيلو أوم',
        '100 كيلو أوم'
      ],
      c: 2,
      e: 'تستخدم مقاومات 10K Ohm مع حساسات الانحناء لتكوين دوائر مقسم الجهد.'
    },

    {
      q: 'ما هي المداخل المستخدمة لقراءة الحساسات الخمسة في Arduino Uno Rev3؟',
      a: [
        'D0 إلى D4',
        'A0 إلى A4',
        'D5 إلى D9',
        'A5 فقط'
      ],
      c: 1,
      e: 'يمكن توصيل الحساسات الخمسة بالمداخل التناظرية A0 وA1 وA2 وA3 وA4.'
    },

    {
      q: 'ما دقة محول ADC في Arduino Uno Rev3؟',
      a: [
        '8-bit',
        '10-bit',
        '12-bit',
        '16-bit'
      ],
      c: 1,
      e: 'يحتوي Arduino Uno Rev3 على محول ADC بدقة 10-bit، ويعطي analogRead قيما من 0 إلى 1023.'
    },

    {
      q: 'ما وظيفة دائرة مقسم الجهد Voltage Divider؟',
      a: [
        'زيادة سرعة المعالج',
        'تحويل تغير المقاومة إلى جهد قابل للقياس',
        'تخزين الإشارات',
        'تشغيل شبكة Wi-Fi'
      ],
      c: 1,
      e: 'تساعد دائرة مقسم الجهد على تحويل تغير مقاومة حساس الانحناء إلى تغير في الجهد يمكن قراءته بواسطة المدخل التناظري.'
    },

    {
      q: 'ما الحد الأقصى لجهد الإشارة على المدخل التناظري في ظروف التشغيل العادية لـ Arduino Uno Rev3؟',
      a: [
        '1V',
        '3.3V',
        '5V',
        '12V'
      ],
      c: 2,
      e: 'يعمل Arduino Uno Rev3 بمنطق 5V، ويجب ألا يتجاوز جهد المدخل التناظري جهد مرجع ADC المستخدم، وهو 5V افتراضيا.'
    },

    {
      q: 'كيف يتم نقل البيانات بين Arduino Uno Rev3 والتطبيق عبر USB؟',
      a: [
        'Wi-Fi',
        'Bluetooth',
        'Serial Communication',
        'NFC'
      ],
      c: 2,
      e: 'يمكن استخدام الاتصال التسلسلي Serial عبر USB لإرسال قراءات الحساسات إلى التطبيق.'
    },

    {
      q: 'هل يحتوي Arduino Uno Rev3 على Wi-Fi وBluetooth مدمجين؟',
      a: [
        'نعم، كلاهما',
        'يحتوي على Wi-Fi فقط',
        'يحتوي على Bluetooth فقط',
        'لا، يحتاج إلى وحدات إضافية'
      ],
      c: 3,
      e: 'Arduino Uno Rev3 التقليدي لا يحتوي على Wi-Fi أو Bluetooth مدمجين، ويمكن إضافة وحدات اتصال خارجية عند الحاجة.'
    },

    {
      q: 'كيف يتعرف النموذج الأولي الحالي على الإشارات؟',
      a: [
        'يفهم جميع الإشارات تلقائيا',
        'يقارن القراءات بقوالب ثابتة تم إعدادها',
        'يحلل الفيديو باستخدام الإنترنت',
        'يستخدم ChatGPT مباشرة'
      ],
      c: 1,
      e: 'يعتمد النموذج الأولي على مطابقة قراءات الحساسات مع قوالب إيماءات محددة، ولا يمثل ذلك نموذجا ذكيا مدربا على جميع إشارات اللغة.'
    },

    {
      q: 'هل المشروع الحالي مترجم كامل ومعتمد للغة الإشارة المصرية؟',
      a: [
        'نعم، لجميع الإشارات',
        'نعم، ويفهم الجمل تلقائيا',
        'لا، هو نموذج أولي يحتاج إلى جمع بيانات واختبارات',
        'لا يحتاج إلى معايرة'
      ],
      c: 2,
      e: 'يحتاج المشروع إلى جمع بيانات حقيقية والتحقق من معاني الإشارات ودقتها بالتعاون مع مستخدمي لغة الإشارة المصرية.'
    }
  ];


  /* =========================================================
     Quiz State
     ========================================================= */

  let current = 0;
  let answers = Array(questions.length).fill(null);


  /* =========================================================
     DOM Elements
     ========================================================= */

  const quizContent = document.getElementById('quizContent');
  const progressText = document.getElementById('quizProgressText');
  const progressBar = document.getElementById('quizProgressBar');

  const prevBtn = document.getElementById('prevQuestion');
  const nextBtn = document.getElementById('nextQuestion');

  const resultBox = document.getElementById('quizResult');
  const quizSection = document.getElementById('quiz');


  /* =========================================================
     Initialization Validation
     ========================================================= */

  if (
    !quizContent ||
    !progressText ||
    !progressBar ||
    !prevBtn ||
    !nextBtn ||
    !resultBox
  ) {
    console.error(
      'MARO Quiz initialization failed: Required HTML elements are missing.'
    );
    return;
  }


  /* =========================================================
     Render Question
     ========================================================= */

  function renderQuestion() {

    const item = questions[current];

    progressText.textContent =
      `السؤال ${current + 1} من ${questions.length}`;

    progressBar.style.width =
      `${((current + 1) / questions.length) * 100}%`;

    quizContent.replaceChildren();

    // Question title
    const heading = document.createElement('h3');

    heading.className = 'question-title';
    heading.textContent = item.q;

    quizContent.appendChild(heading);


    // Answers container
    const list = document.createElement('div');

    list.className = 'answers';


    item.a.forEach((answer, index) => {

      const label = document.createElement('label');

      label.className =
        'answer-option' +
        (answers[current] === index ? ' selected' : '');


      const input = document.createElement('input');

      input.type = 'radio';
      input.name = 'quiz-answer';
      input.value = index;
      input.checked = answers[current] === index;


      input.addEventListener('change', () => {

        answers[current] = index;

        renderQuestion();

      });


      const span = document.createElement('span');

      span.textContent = answer;

      label.append(input, span);

      list.appendChild(label);

    });


    quizContent.appendChild(list);


    // Navigation buttons
    prevBtn.disabled = current === 0;

    nextBtn.disabled = false;

    nextBtn.textContent =
      current === questions.length - 1
        ? 'إنهاء الاختبار'
        : 'التالي';

  }


  /* =========================================================
     Previous Question
     ========================================================= */

  prevBtn.addEventListener('click', () => {

    if (current > 0) {

      current--;

      renderQuestion();

    }

  });


  /* =========================================================
     Next Question
     ========================================================= */

  nextBtn.addEventListener('click', () => {

    if (answers[current] === null) {

      alert('اختر إجابة قبل الانتقال للسؤال التالي');

      return;

    }


    if (current < questions.length - 1) {

      current++;

      renderQuestion();

    } else {

      showResult();

    }

  });


  /* =========================================================
     Show Quiz Results
     ========================================================= */

  function showResult() {

    const score = questions.reduce(

      (sum, question, index) => {

        return sum +
          (answers[index] === question.c ? 1 : 0);

      },

      0

    );


    const percent = Math.round(
      (score / questions.length) * 100
    );


    resultBox.replaceChildren();


    // Result heading
    const heading = document.createElement('h3');

    heading.textContent = 'نتيجتك في الاختبار';


    // Score
    const scoreNumber = document.createElement('div');

    scoreNumber.className = 'score-number';

    scoreNumber.textContent =
      `${score} / ${questions.length}`;


    // Evaluation
    const evaluation = document.createElement('b');

    evaluation.textContent =
      `${percent}% — ${
        percent >= 80
          ? 'ممتاز!'
          : percent >= 60
            ? 'جيد جدا، واصل التعلم'
            : 'راجع شرح المشروع وحاول مرة أخرى'
      }`;


    resultBox.append(
      heading,
      scoreNumber,
      evaluation
    );


    /* =====================================================
       Answer Review
       ===================================================== */

    const reviewContainer = document.createElement('div');

    reviewContainer.className = 'quiz-review';

    reviewContainer.style.marginTop = '14px';


    questions.forEach((question, index) => {

      const correct = answers[index] === question.c;

      const review = document.createElement('div');

      review.className = 'review-item';


      // Answer status
      const status = document.createElement('strong');

      status.className = correct ? 'correct' : 'wrong';

      status.textContent =
        `${index + 1}. ${
          correct
            ? 'إجابة صحيحة'
            : 'إجابة غير صحيحة'
        }`;


      // Question
      const questionText = document.createElement('span');

      questionText.textContent = question.q;


      // Correct answer
      const correctAnswer = document.createElement('span');

      correctAnswer.textContent =
        `الإجابة الصحيحة: ${question.a[question.c]}`;


      // Explanation
      const explanation = document.createElement('span');

      explanation.style.color = '#9eb4c7';

      explanation.textContent = question.e;


      review.append(
        status,
        questionText,
        document.createElement('br'),
        correctAnswer,
        document.createElement('br'),
        explanation
      );


      reviewContainer.appendChild(review);

    });


    resultBox.appendChild(reviewContainer);


    /* =====================================================
       Retry Button
       ===================================================== */

    const retryBtn = document.createElement('button');

    retryBtn.type = 'button';

    retryBtn.className = 'btn primary';

    retryBtn.style.marginTop = '15px';

    retryBtn.textContent = 'إعادة الاختبار';


    retryBtn.addEventListener('click', () => {

      answers = Array(questions.length).fill(null);

      current = 0;

      resultBox.hidden = true;

      nextBtn.disabled = false;

      prevBtn.disabled = false;

      progressBar.style.width = '0%';

      renderQuestion();


      if (quizSection) {

        quizSection.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });

      }

    });


    resultBox.appendChild(retryBtn);


    // Display results
    resultBox.hidden = false;

    nextBtn.disabled = true;

    prevBtn.disabled = true;


    resultBox.scrollIntoView({

      behavior: 'smooth',

      block: 'start'

    });

  }


  /* =========================================================
     Start Quiz
     ========================================================= */

  resultBox.hidden = true;

  renderQuestion();


  console.log(
    'MARO Smart Sign Glove Quiz initialized successfully - Arduino Uno Rev3'
  );

});
