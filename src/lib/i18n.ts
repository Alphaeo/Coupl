import 'expo-sqlite/localStorage/install';
import { useSyncExternalStore } from 'react';
import { fmt } from './money';

const fr = {
  'tab.budget': 'Budget', 'tab.expenses': 'Dépenses', 'tab.chores': 'Tâches', 'tab.calendar': 'Agenda', 'tab.appointments': 'Rendez-vous',
  add: 'Ajouter', openMenu: 'Réglages et options', openAdvisor: 'Ouvrir le conseiller', closeMenu: 'Fermer le menu',
  nobody: 'Personne', both: 'Nous deux', youSuffix: ' (toi)', partner: 'ton/ta partenaire', signOut: 'Se déconnecter',

  tagline: 'Le budget, la maison et l’agenda, à deux.',
  email: 'Adresse e-mail', password: 'Mot de passe', signUp: 'Créer mon compte', signIn: 'Se connecter',
  toSignIn: 'J’ai déjà un compte', toSignUp: 'Pas encore de compte ? En créer un',
  confirmEmail: 'Compte créé : confirme ton adresse via le mail reçu, puis connecte-toi.',

  welcome: 'Bienvenue sur Coupl', yourName: 'Ton prénom',
  needName: 'Indique ton prénom pour que ton/ta partenaire te reconnaisse.', needCode: 'Entre le code reçu de ton/ta partenaire.',
  firstTitle: 'Premier de vous deux ?', firstBody: 'Crée votre espace, puis partage le code d’invitation.',
  create: 'Créer notre espace', gotCode: 'Tu as reçu un code ?', codePh: 'Ex. 4F9A2C', join: 'Rejoindre l’espace',

  leftToPlan: 'Reste à répartir ce mois', overIncome: 'Plafonds au-dessus des revenus de {x}', plannedOf: '{a} prévus sur {b} de revenus',
  income: 'Revenus mensuels nets', caps: 'Plafonds par catégorie', capsEmpty: 'Ajoute vos premières catégories avec les suggestions ci-dessous.',
  addCat: 'Ajouter une catégorie', otherCatPh: 'Autre catégorie, ex. Animaux', catHint: 'Appui long sur une catégorie pour la supprimer',
  'sug.home': 'Logement', 'sug.groceries': 'Courses', 'sug.transport': 'Transport', 'sug.energy': 'Énergie', 'sug.subs': 'Abonnements',
  'sug.outings': 'Sorties', 'sug.health': 'Santé', 'sug.holidays': 'Vacances', 'sug.gifts': 'Cadeaux', 'sug.savings': 'Épargne',

  spentMonth: 'Dépensé ce mois-ci', even: 'Vous êtes quittes.', owesYou: '{p} te doit {x}', youOwe: 'Tu dois {x} à {p}',
  byCat: 'Par catégorie', latest: 'Dernières dépenses',
  noExpenses: 'Aucune dépense ce mois-ci. Ajoute la première, par exemple les courses de la semaine.',
  addExpense: 'Ajouter une dépense', noCategory: 'Sans catégorie',

  newExpense: 'Nouvelle dépense', editExpense: 'Modifier la dépense', amount: 'Montant', notePh: 'Note, ex. Courses Carrefour',
  category: 'Catégorie', noCats: 'Aucune catégorie : crée-les dans l’onglet Budget.', paidBy: 'Payé par',
  badAmount: 'Montant invalide.', saveChanges: 'Enregistrer les modifications', saveExpense: 'Ajouter la dépense', deleteExpense: 'Supprimer cette dépense',

  thisWeek: 'Cette semaine',
  weeklyEmpty: 'Les incontournables de la semaine : sortir les poubelles, changer les draps… Coche « Chaque semaine » en ajoutant une tâche.',
  nothingTodo: 'Rien à faire', nTodo: '{n} à faire', allChores: 'Toutes les tâches', choresEmpty: 'Rien à faire ici. Profitez-en.',
  newChore: 'Nouvelle tâche', chorePh: 'Ex. Sortir les poubelles', weekly: 'Chaque semaine (obligatoire)', addChore: 'Ajouter la tâche',
  tapHint: 'Toucher pour cocher · appui long pour supprimer', who: 'Qui ?',
  'cat.Cuisine': 'Cuisine', 'cat.Ménage': 'Ménage', 'cat.Linge': 'Linge', 'cat.Courses': 'Courses', 'cat.Admin': 'Admin', 'cat.Maison': 'Maison',

  groceries: 'Liste de courses', groceriesPh: 'Lait, pain, œufs… (un article par ligne)', addItems: 'Ajouter à la liste',
  groceriesEmpty: 'La liste est vide. Écrivez ce qu’il manque à la maison.', clearDone: 'Retirer les articles cochés', nToBuy: '{n} à acheter',

  nothingThatDay: 'Rien de prévu ce jour-là.', addThatDay: 'Ajouter ce jour-là', eventPh: 'Ex. Dîner chez mes parents',
  optTimePh: 'Heure (facultatif), ex. 19:30', addToAgenda: 'Ajouter à l’agenda', eventHint: 'Appui long sur un événement pour le supprimer',
  needTitle: 'Donne un titre à l’événement.', badTime: 'Heure au format 19:30.',
  prevMonth: 'Mois précédent', nextMonth: 'Mois suivant', weekdays: 'LMMJVSD',

  today: 'Aujourd’hui', tomorrow: 'Demain', inDays: 'Dans {n} jours', forWho: 'Pour {p}', forUs: 'Pour nous deux',
  noAppt: 'Aucun rendez-vous à venir',
  apptEmpty: 'Notez ici les rendez-vous importants de la famille : médecin, dentiste, vaccins des enfants, banque… Ils apparaissent aussi dans l’agenda.',
  addAppt: 'Ajouter un rendez-vous', nextAppt: 'Prochain rendez-vous', atTime: ' à {t}', then: 'Ensuite',
  apptHint: 'Appui long sur un rendez-vous pour le supprimer',
  newAppt: 'Nouveau rendez-vous', type: 'Type', withWhoPh: 'Avec qui ? ex. Dr Martin, pédiatre', placePh: 'Lieu (facultatif), ex. Cabinet rue de la Paix',
  timePh: 'Heure, ex. 14:30', forWhom: 'Pour qui', notesPh: 'Notes, ex. apporter la carte Vitale',
  needWith: 'Indique avec qui, ex. Dr Martin.', saveAppt: 'Enregistrer le rendez-vous',
  'kind.medecin': 'Médecin', 'kind.dentiste': 'Dentiste', 'kind.specialiste': 'Spécialiste', 'kind.enfants': 'Enfants',
  'kind.veto': 'Vétérinaire', 'kind.admin': 'Administratif', 'kind.autre': 'Autre',

  advisor: 'Conseiller', chatTitle: 'Un conseil à deux ?',
  chatIntro: 'Je m’appuie sur votre budget, vos tâches et votre agenda. Les suggestions restent à valider par vous.',
  q1: 'Où peut-on économiser ce mois-ci ?', q2: 'Une idée de sortie pas chère ce week-end', q3: 'Comment mieux répartir nos tâches ?',
  q4: 'Aide-nous à fixer nos plafonds de budget', askPh: 'Votre question…', send: 'Envoyer',
  chatError: 'Oups, le conseiller ne répond pas ({d}).', emptyReply: 'Réponse vide.',

  settings: 'Paramètres', services: 'Services', yourCouple: 'Votre couple',
  notJoined: 'Ton/ta partenaire n’a pas encore rejoint. Partage ce code :', shareCode: 'Partager le code', refresh: 'Actualiser',
  myName: 'Mon prénom', nameSaved: 'Prénom enregistré.', language: 'Langue', coupleCode: 'Code du couple : {c}',
  invite: 'Rejoins-moi sur Coupl avec le code {c}', advisorDesc: 'Des idées à partir de vos données',
  offers: 'Offres et bons plans', offersSoon: 'Bientôt : des offres pensées pour les couples.', soon: 'Bientôt',
  version: 'Coupl · version {v}',
  forgot: 'Mot de passe oublié ?', resetTitle: 'Réinitialiser le mot de passe', sendCode: 'Recevoir un code',
  codeSent: 'Code envoyé à {e}. Regarde aussi dans les spams.', otpPh: 'Code reçu par e-mail', verifyCode: 'Valider le code',
  backToSignIn: 'Retour à la connexion', needEmail: 'Entre ton adresse e-mail.',
  newPasswordTitle: 'Choisis un nouveau mot de passe', newPassword: 'Nouveau mot de passe', savePassword: 'Enregistrer le mot de passe',
  passwordTooShort: 'Au moins 6 caractères.',

  split: 'Partage des dépenses', splitEqual: '50/50', splitIncome: 'Au prorata des revenus', splitCustom: 'Personnalisé',
  myPartPh: 'Ma part en %', splitInfo: 'Tu prends en charge {p} % de chaque dépense.',
  settleUp: 'On est quittes', settleConfirm: 'Remettre le solde à zéro ? Les dépenses restent dans l’historique.',
  cancel: 'Annuler', confirm: 'Confirmer', sinceDate: 'Depuis le {d}',

  sixMonths: '6 derniers mois', spentIn: 'Dépensé en {m}', expensesOf: 'Dépenses de {m}', noExpensesMonth: 'Aucune dépense ce mois-là.',

  recurring: 'Dépenses récurrentes', recurringDesc: '{x} par mois, ajoutés automatiquement',
  recurringEmpty: 'Loyer, abonnements, crédit… Saisis-les une fois : elles s’ajoutent toutes seules chaque mois.',
  manage: 'Gérer', labelPh: 'Libellé, ex. Loyer', dayPh: 'Jour du mois (1-31)', everyMonthOn: 'Le {d} de chaque mois',
  addRecurring: 'Ajouter la dépense récurrente', badDay: 'Jour entre 1 et 31.', needLabel: 'Indique un libellé.',
  recurringHint: 'Appui long pour supprimer · ajoutée dans la nuit du jour prévu',

  notifications: 'Rappels et résumé', notifDesc: 'Rendez-vous la veille et 1 h avant, résumé le dimanche soir',
  notifDenied: 'Notifications refusées : autorise-les dans les réglages du téléphone.',
  remindTomorrow: 'Demain : {title}', remindSoon: 'Dans 1 h : {title}',
  weekReadyTitle: 'Votre semaine à deux', weekReadyBody: 'Le résumé de la semaine est prêt.',

  theme: 'Apparence', themeSystem: 'Système', themeLight: 'Clair', themeDark: 'Sombre',

  weekSummary: 'Résumé de la semaine', weekSpent: 'Dépensé cette semaine', choresDone: 'Tâches faites',
  choresDoneOf: '{done} sur {total}', comingUp: 'Dans les 7 prochains jours', nothingComing: 'Rien de prévu.',
  monthLeft: 'Reste du budget ce mois-ci', seeSummary: 'Voir le résumé', summaryTeaser: 'C’est le week-end : faites le point sur votre semaine.',
};

type Key = keyof typeof fr;

const en: Record<Key, string> = {
  'tab.budget': 'Budget', 'tab.expenses': 'Spending', 'tab.chores': 'Chores', 'tab.calendar': 'Calendar', 'tab.appointments': 'Appointments',
  add: 'Add', openMenu: 'Settings and options', openAdvisor: 'Open the advisor', closeMenu: 'Close menu',
  nobody: 'Nobody', both: 'Both of us', youSuffix: ' (you)', partner: 'your partner', signOut: 'Sign out',

  tagline: 'Budget, home and calendar, together.',
  email: 'Email address', password: 'Password', signUp: 'Create my account', signIn: 'Sign in',
  toSignIn: 'I already have an account', toSignUp: 'No account yet? Create one',
  confirmEmail: 'Account created: confirm your address from the email you received, then sign in.',

  welcome: 'Welcome to Coupl', yourName: 'Your first name',
  needName: 'Enter your first name so your partner recognises you.', needCode: 'Enter the code your partner sent you.',
  firstTitle: 'First of you two?', firstBody: 'Create your space, then share the invite code.',
  create: 'Create our space', gotCode: 'Got a code?', codePh: 'E.g. 4F9A2C', join: 'Join the space',

  leftToPlan: 'Left to plan this month', overIncome: 'Limits exceed income by {x}', plannedOf: '{a} planned out of {b} income',
  income: 'Monthly net income', caps: 'Limits by category', capsEmpty: 'Add your first categories with the suggestions below.',
  addCat: 'Add a category', otherCatPh: 'Other category, e.g. Pets', catHint: 'Long-press a category to delete it',
  'sug.home': 'Housing', 'sug.groceries': 'Groceries', 'sug.transport': 'Transport', 'sug.energy': 'Energy', 'sug.subs': 'Subscriptions',
  'sug.outings': 'Going out', 'sug.health': 'Health', 'sug.holidays': 'Holidays', 'sug.gifts': 'Gifts', 'sug.savings': 'Savings',

  spentMonth: 'Spent this month', even: 'You’re even.', owesYou: '{p} owes you {x}', youOwe: 'You owe {p} {x}',
  byCat: 'By category', latest: 'Latest expenses',
  noExpenses: 'No expenses this month. Add the first one, like this week’s groceries.',
  addExpense: 'Add an expense', noCategory: 'Uncategorised',

  newExpense: 'New expense', editExpense: 'Edit expense', amount: 'Amount', notePh: 'Note, e.g. Supermarket',
  category: 'Category', noCats: 'No categories yet: create them in the Budget tab.', paidBy: 'Paid by',
  badAmount: 'Invalid amount.', saveChanges: 'Save changes', saveExpense: 'Add the expense', deleteExpense: 'Delete this expense',

  thisWeek: 'This week',
  weeklyEmpty: 'The weekly must-dos: take out the bins, change the sheets… Tick “Every week” when adding a chore.',
  nothingTodo: 'Nothing to do', nTodo: '{n} to do', allChores: 'All chores', choresEmpty: 'Nothing to do here. Enjoy.',
  newChore: 'New chore', chorePh: 'E.g. Take out the bins', weekly: 'Every week (required)', addChore: 'Add the chore',
  tapHint: 'Tap to tick · long-press to delete', who: 'Who?',
  'cat.Cuisine': 'Cooking', 'cat.Ménage': 'Cleaning', 'cat.Linge': 'Laundry', 'cat.Courses': 'Shopping', 'cat.Admin': 'Admin', 'cat.Maison': 'Home',

  groceries: 'Shopping list', groceriesPh: 'Milk, bread, eggs… (one item per line)', addItems: 'Add to the list',
  groceriesEmpty: 'The list is empty. Write down what you’re out of.', clearDone: 'Remove ticked items', nToBuy: '{n} to buy',

  nothingThatDay: 'Nothing planned that day.', addThatDay: 'Add on this day', eventPh: 'E.g. Dinner at my parents’',
  optTimePh: 'Time (optional), e.g. 19:30', addToAgenda: 'Add to calendar', eventHint: 'Long-press an event to delete it',
  needTitle: 'Give the event a title.', badTime: 'Time as 19:30.',
  prevMonth: 'Previous month', nextMonth: 'Next month', weekdays: 'MTWTFSS',

  today: 'Today', tomorrow: 'Tomorrow', inDays: 'In {n} days', forWho: 'For {p}', forUs: 'For both of us',
  noAppt: 'No upcoming appointments',
  apptEmpty: 'Keep the family’s important appointments here: doctor, dentist, kids’ vaccines, bank… They also show in the calendar.',
  addAppt: 'Add an appointment', nextAppt: 'Next appointment', atTime: ' at {t}', then: 'Later',
  apptHint: 'Long-press an appointment to delete it',
  newAppt: 'New appointment', type: 'Type', withWhoPh: 'With whom? e.g. Dr Martin, paediatrician', placePh: 'Place (optional), e.g. Clinic on Main St',
  timePh: 'Time, e.g. 14:30', forWhom: 'For whom', notesPh: 'Notes, e.g. bring the health card',
  needWith: 'Say with whom, e.g. Dr Martin.', saveAppt: 'Save the appointment',
  'kind.medecin': 'Doctor', 'kind.dentiste': 'Dentist', 'kind.specialiste': 'Specialist', 'kind.enfants': 'Kids',
  'kind.veto': 'Vet', 'kind.admin': 'Paperwork', 'kind.autre': 'Other',

  advisor: 'Advisor', chatTitle: 'Advice for two?',
  chatIntro: 'I use your budget, chores and calendar. Suggestions are yours to approve.',
  q1: 'Where can we save this month?', q2: 'A cheap idea for this weekend', q3: 'How can we share chores better?',
  q4: 'Help us set our budget limits', askPh: 'Your question…', send: 'Send',
  chatError: 'Oops, the advisor isn’t answering ({d}).', emptyReply: 'Empty reply.',

  settings: 'Settings', services: 'Services', yourCouple: 'Your couple',
  notJoined: 'Your partner hasn’t joined yet. Share this code:', shareCode: 'Share the code', refresh: 'Refresh',
  myName: 'My first name', nameSaved: 'Name saved.', language: 'Language', coupleCode: 'Couple code: {c}',
  invite: 'Join me on Coupl with the code {c}', advisorDesc: 'Ideas based on your data',
  offers: 'Offers and deals', offersSoon: 'Coming soon: offers made for couples.', soon: 'Soon',
  version: 'Coupl · version {v}',
  forgot: 'Forgot password?', resetTitle: 'Reset password', sendCode: 'Get a code',
  codeSent: 'Code sent to {e}. Check your spam too.', otpPh: 'Code from the email', verifyCode: 'Confirm the code',
  backToSignIn: 'Back to sign in', needEmail: 'Enter your email address.',
  newPasswordTitle: 'Choose a new password', newPassword: 'New password', savePassword: 'Save password',
  passwordTooShort: 'At least 6 characters.',

  split: 'Expense split', splitEqual: '50/50', splitIncome: 'By income', splitCustom: 'Custom',
  myPartPh: 'My share in %', splitInfo: 'You cover {p}% of each expense.',
  settleUp: 'We’re even', settleConfirm: 'Reset the balance to zero? Expenses stay in the history.',
  cancel: 'Cancel', confirm: 'Confirm', sinceDate: 'Since {d}',

  sixMonths: 'Last 6 months', spentIn: 'Spent in {m}', expensesOf: '{m} expenses', noExpensesMonth: 'No expenses that month.',

  recurring: 'Recurring expenses', recurringDesc: '{x} a month, added automatically',
  recurringEmpty: 'Rent, subscriptions, loans… Enter them once and they’re added every month.',
  manage: 'Manage', labelPh: 'Label, e.g. Rent', dayPh: 'Day of month (1-31)', everyMonthOn: 'Day {d} of every month',
  addRecurring: 'Add recurring expense', badDay: 'Day between 1 and 31.', needLabel: 'Enter a label.',
  recurringHint: 'Long-press to delete · added overnight on the due day',

  notifications: 'Reminders and summary', notifDesc: 'Appointments the day before and 1 h before, summary on Sunday evening',
  notifDenied: 'Notifications are blocked: allow them in your phone settings.',
  remindTomorrow: 'Tomorrow: {title}', remindSoon: 'In 1 h: {title}',
  weekReadyTitle: 'Your week together', weekReadyBody: 'Your weekly summary is ready.',

  theme: 'Appearance', themeSystem: 'System', themeLight: 'Light', themeDark: 'Dark',

  weekSummary: 'Weekly summary', weekSpent: 'Spent this week', choresDone: 'Chores done',
  choresDoneOf: '{done} of {total}', comingUp: 'Next 7 days', nothingComing: 'Nothing planned.',
  monthLeft: 'Budget left this month', seeSummary: 'See the summary', summaryTeaser: 'It’s the weekend: look back on your week.',
};

const ko: Record<Key, string> = {
  'tab.budget': '예산', 'tab.expenses': '지출', 'tab.chores': '집안일', 'tab.calendar': '일정', 'tab.appointments': '예약',
  add: '추가', openMenu: '설정 및 옵션', openAdvisor: '상담사 열기', closeMenu: '메뉴 닫기',
  nobody: '없음', both: '우리 둘', youSuffix: ' (나)', partner: '파트너', signOut: '로그아웃',

  tagline: '예산, 집안일, 일정을 둘이 함께.',
  email: '이메일 주소', password: '비밀번호', signUp: '계정 만들기', signIn: '로그인',
  toSignIn: '이미 계정이 있어요', toSignUp: '아직 계정이 없나요? 만들기',
  confirmEmail: '계정이 생성되었어요. 받은 메일에서 주소를 인증한 뒤 로그인하세요.',

  welcome: 'Coupl에 오신 걸 환영해요', yourName: '이름',
  needName: '파트너가 알아볼 수 있도록 이름을 입력하세요.', needCode: '파트너에게 받은 코드를 입력하세요.',
  firstTitle: '둘 중 먼저 시작하나요?', firstBody: '공간을 만든 뒤 초대 코드를 공유하세요.',
  create: '우리 공간 만들기', gotCode: '코드를 받았나요?', codePh: '예: 4F9A2C', join: '공간 참여하기',

  leftToPlan: '이번 달 남은 배분 금액', overIncome: '한도가 수입보다 {x} 많아요', plannedOf: '수입 {b} 중 {a} 계획',
  income: '월 실수령액', caps: '카테고리별 한도', capsEmpty: '아래 추천 항목으로 첫 카테고리를 추가하세요.',
  addCat: '카테고리 추가', otherCatPh: '다른 카테고리, 예: 반려동물', catHint: '카테고리를 길게 눌러 삭제',
  'sug.home': '주거', 'sug.groceries': '장보기', 'sug.transport': '교통', 'sug.energy': '공과금', 'sug.subs': '구독',
  'sug.outings': '외식·여가', 'sug.health': '건강', 'sug.holidays': '여행', 'sug.gifts': '선물', 'sug.savings': '저축',

  spentMonth: '이번 달 지출', even: '정산 완료예요.', owesYou: '{p}님이 나에게 {x}을(를) 줘야 해요', youOwe: '{p}님에게 {x}을(를) 줘야 해요',
  byCat: '카테고리별', latest: '최근 지출',
  noExpenses: '이번 달 지출이 없어요. 이번 주 장보기처럼 첫 지출을 추가해 보세요.',
  addExpense: '지출 추가', noCategory: '미분류',

  newExpense: '새 지출', editExpense: '지출 수정', amount: '금액', notePh: '메모, 예: 마트 장보기',
  category: '카테고리', noCats: '카테고리가 없어요. 예산 탭에서 만드세요.', paidBy: '결제한 사람',
  badAmount: '금액이 올바르지 않아요.', saveChanges: '변경 사항 저장', saveExpense: '지출 추가하기', deleteExpense: '이 지출 삭제',

  thisWeek: '이번 주',
  weeklyEmpty: '매주 꼭 할 일: 쓰레기 버리기, 침구 갈기… 집안일을 추가할 때 ‘매주’를 켜세요.',
  nothingTodo: '할 일 없음', nTodo: '{n}개 남음', allChores: '모든 집안일', choresEmpty: '여기엔 할 일이 없어요. 쉬세요.',
  newChore: '새 집안일', chorePh: '예: 쓰레기 버리기', weekly: '매주 (필수)', addChore: '집안일 추가',
  tapHint: '눌러서 체크 · 길게 눌러 삭제', who: '누가?',
  'cat.Cuisine': '요리', 'cat.Ménage': '청소', 'cat.Linge': '빨래', 'cat.Courses': '장보기', 'cat.Admin': '서류', 'cat.Maison': '집 관리',

  groceries: '장보기 목록', groceriesPh: '우유, 빵, 달걀… (한 줄에 하나씩)', addItems: '목록에 추가',
  groceriesEmpty: '목록이 비어 있어요. 집에 떨어진 것을 적어 두세요.', clearDone: '체크한 항목 지우기', nToBuy: '{n}개 살 것',

  nothingThatDay: '이날은 일정이 없어요.', addThatDay: '이날에 추가', eventPh: '예: 부모님 댁 저녁 식사',
  optTimePh: '시간 (선택), 예: 19:30', addToAgenda: '일정에 추가', eventHint: '일정을 길게 눌러 삭제',
  needTitle: '일정 제목을 입력하세요.', badTime: '시간은 19:30 형식으로 입력하세요.',
  prevMonth: '이전 달', nextMonth: '다음 달', weekdays: '월화수목금토일',

  today: '오늘', tomorrow: '내일', inDays: '{n}일 후', forWho: '{p}님', forUs: '우리 둘',
  noAppt: '예정된 예약이 없어요',
  apptEmpty: '병원, 치과, 아이 예방접종, 은행 등 가족의 중요한 예약을 여기에 적어 두세요. 일정에도 함께 표시돼요.',
  addAppt: '예약 추가', nextAppt: '다음 예약', atTime: ' {t}', then: '이후 예약',
  apptHint: '예약을 길게 눌러 삭제',
  newAppt: '새 예약', type: '종류', withWhoPh: '누구와? 예: 김 원장님, 소아과', placePh: '장소 (선택), 예: 강남 ○○의원',
  timePh: '시간, 예: 14:30', forWhom: '누구의 예약', notesPh: '메모, 예: 건강보험증 챙기기',
  needWith: '누구와의 예약인지 입력하세요. 예: 김 원장님', saveAppt: '예약 저장',
  'kind.medecin': '병원', 'kind.dentiste': '치과', 'kind.specialiste': '전문의', 'kind.enfants': '아이',
  'kind.veto': '동물병원', 'kind.admin': '행정', 'kind.autre': '기타',

  advisor: '상담사', chatTitle: '둘을 위한 조언이 필요한가요?',
  chatIntro: '예산, 집안일, 일정을 바탕으로 답해요. 제안은 두 분이 직접 판단하세요.',
  q1: '이번 달 어디서 아낄 수 있을까?', q2: '이번 주말 저렴한 데이트 아이디어', q3: '집안일을 더 잘 나누려면?',
  q4: '예산 한도 정하는 걸 도와줘', askPh: '질문을 입력하세요…', send: '보내기',
  chatError: '상담사가 응답하지 않아요 ({d}).', emptyReply: '빈 응답이에요.',

  settings: '설정', services: '서비스', yourCouple: '우리 커플',
  notJoined: '파트너가 아직 참여하지 않았어요. 이 코드를 공유하세요:', shareCode: '코드 공유', refresh: '새로고침',
  myName: '내 이름', nameSaved: '이름이 저장되었어요.', language: '언어', coupleCode: '커플 코드: {c}',
  invite: 'Coupl에서 함께해요! 코드: {c}', advisorDesc: '우리 데이터를 바탕으로 한 아이디어',
  offers: '혜택 및 할인', offersSoon: '곧 커플을 위한 혜택이 준비돼요.', soon: '곧 출시',
  version: 'Coupl · 버전 {v}',
  forgot: '비밀번호를 잊으셨나요?', resetTitle: '비밀번호 재설정', sendCode: '코드 받기',
  codeSent: '{e}(으)로 코드를 보냈어요. 스팸함도 확인하세요.', otpPh: '이메일로 받은 코드', verifyCode: '코드 확인',
  backToSignIn: '로그인으로 돌아가기', needEmail: '이메일 주소를 입력하세요.',
  newPasswordTitle: '새 비밀번호를 정하세요', newPassword: '새 비밀번호', savePassword: '비밀번호 저장',
  passwordTooShort: '6자 이상 입력하세요.',

  split: '지출 분담', splitEqual: '50/50', splitIncome: '수입 비례', splitCustom: '직접 설정',
  myPartPh: '내 부담 비율 (%)', splitInfo: '각 지출의 {p}%를 부담해요.',
  settleUp: '정산 완료', settleConfirm: '잔액을 0으로 초기화할까요? 지출 내역은 그대로 남아요.',
  cancel: '취소', confirm: '확인', sinceDate: '{d}부터',

  sixMonths: '최근 6개월', spentIn: '{m} 지출', expensesOf: '{m} 지출 내역', noExpensesMonth: '그달에는 지출이 없어요.',

  recurring: '정기 지출', recurringDesc: '매달 {x}, 자동으로 추가돼요',
  recurringEmpty: '월세, 구독, 대출… 한 번만 입력하면 매달 자동으로 추가돼요.',
  manage: '관리', labelPh: '항목명, 예: 월세', dayPh: '매달 날짜 (1-31)', everyMonthOn: '매달 {d}일',
  addRecurring: '정기 지출 추가', badDay: '1에서 31 사이로 입력하세요.', needLabel: '항목명을 입력하세요.',
  recurringHint: '길게 눌러 삭제 · 지정한 날 밤에 추가돼요',

  notifications: '알림 및 요약', notifDesc: '예약 전날과 1시간 전, 일요일 저녁 주간 요약',
  notifDenied: '알림이 꺼져 있어요. 휴대폰 설정에서 허용하세요.',
  remindTomorrow: '내일: {title}', remindSoon: '1시간 후: {title}',
  weekReadyTitle: '우리의 한 주', weekReadyBody: '이번 주 요약이 준비됐어요.',

  theme: '화면 모드', themeSystem: '시스템', themeLight: '라이트', themeDark: '다크',

  weekSummary: '주간 요약', weekSpent: '이번 주 지출', choresDone: '완료한 집안일',
  choresDoneOf: '{total}개 중 {done}개', comingUp: '앞으로 7일', nothingComing: '예정된 일정이 없어요.',
  monthLeft: '이번 달 남은 예산', seeSummary: '요약 보기', summaryTeaser: '주말이에요. 이번 주를 돌아보세요.',
};

export type Lang = 'fr' | 'en' | 'ko';
export const LANGS: { code: Lang; label: string }[] = [
  { code: 'fr', label: 'Français' }, { code: 'en', label: 'English' }, { code: 'ko', label: '한국어' },
];
const dicts: Record<Lang, Record<Key, string>> = { fr, en, ko };
const LOCALES: Record<Lang, string> = { fr: 'fr-FR', en: 'en-GB', ko: 'ko-KR' };

const saved = localStorage.getItem('lang');
let lang: Lang = saved === 'en' || saved === 'ko' ? saved : 'fr';
fmt.locale = LOCALES[lang];
const listeners = new Set<() => void>();

export function setLang(l: Lang) {
  lang = l;
  fmt.locale = LOCALES[l];
  localStorage.setItem('lang', l);
  listeners.forEach((f) => f());
}

export const getLang = () => lang;
export const locale = () => LOCALES[lang];

// Root re-renders (and remounts the app) when the language changes.
export const useLang = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, getLang);

export function t(key: Key, vars?: Record<string, string | number>): string {
  const str = dicts[lang][key] ?? fr[key] ?? key;
  return vars ? str.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : str;
}

// Stored codes (chore categories, appointment kinds) are translated at display time.
export const tk = (key: string) => t(key as Key);
