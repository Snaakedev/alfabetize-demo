import React, { useState, useEffect, useCallback, useMemo } from 'react';
// Importa os ícones da Lucide React para substituir os emojis
import { 
  Trophy, Star, Type, Sun, Moon, Home, BookOpen, Lock, Check,
  Target, Zap, GraduationCap, Users, Shield, User, Key, Volume2, ArrowRight,
  Edit, Mail 
} from 'lucide-react';

// Importações do Firebase para autenticação e Firestore
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, onSnapshot, collection, query, where, updateDoc, arrayUnion } from 'firebase/firestore';

  // Your web app's Firebase configuration
  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
  const firebaseConfig = {
    apiKey: "AIzaSyAUbMMKQekoV7dyiepYtw_oJ3488t52WOc",
    authDomain: "alfabetize-14efe.firebaseapp.com",
    projectId: "alfabetize-14efe",
    storageBucket: "alfabetize-14efe.firebasestorage.app",
    messagingSenderId: "175278547856",
    appId: "1:175278547856:web:bcc32407edd514fa8ec915",
    measurementId: "G-FV34LRQ1EY"
  };


const initialAuthToken = null; // No local, não usamos token pré-definido
const appId = 'alfabetizacao-app';
// --- CONFIGURAÇÃO E HOOKS DO FIREBASE ---

function useFirebaseSetup() {
  const [db, setDb] = useState(null);
  const [auth, setAuth] = useState(null);
  const [userId, setUserId] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    if (Object.keys(firebaseConfig).length === 0) {
      console.error("Firebase config is missing.");
      return;
    }

    try {
      const app = initializeApp(firebaseConfig);
      const firestore = getFirestore(app);
      const authInstance = getAuth(app);
      setDb(firestore);
      setAuth(authInstance);

      console.log("Firebase initialized.");

      // Autenticação inicial
      const authenticate = async () => {
        try {
          if (initialAuthToken) {
            await signInWithCustomToken(authInstance, initialAuthToken);
          } else {
            // Tenta login anônimo como fallback, garantindo que sempre haja um UID válido
            await signInAnonymously(authInstance); 
          }
        } catch (error) {
          console.error("Erro na autenticação:", error);
        }
      };

      const unsubscribe = onAuthStateChanged(authInstance, (user) => {
        if (user) {
          setUserId(user.uid);
          console.log("Usuário autenticado:", user.uid);
          setIsAuthReady(true); // O Firebase está pronto apenas quando há um usuário logado
        } else {
          console.log("Nenhum usuário autenticado. Aguardando autenticação...");
          setUserId(null);
          setIsAuthReady(false);
        }
      });

      authenticate();
      return () => unsubscribe();
    } catch (e) {
      console.error("Falha ao inicializar o Firebase:", e);
    }
  }, []);

  return { db, auth, userId, isAuthReady };
}

// --- CONSTANTES E DADOS MOCKADOS ---

const UNIDADES_MOCK = [
  { id: 'u01', title: 'As Vogais', color: 'bg-blue-600', lessons: [
    { id: 'l01', title: 'Lição 1: A', type: 'Leitura', points: 10 },
    { id: 'l02', title: 'Lição 2: E', type: 'Escrita', points: 15 },
    { id: 'l03', title: 'Lição 3: I', type: 'Escuta', points: 10 },
  ]},
  { id: 'u02', title: 'O Alfabeto', color: 'bg-red-600', lessons: [
    { id: 'l04', title: 'Lição 4: B e C', type: 'Leitura', points: 20 },
    { id: 'l05', title: 'Lição 5: D e F', type: 'Escrita', points: 20 },
    { id: 'l06', title: 'Lição 6: Revisão', type: 'Revisão', points: 25 },
  ]},
  { id: 'u03', title: 'Sílabas Simples', color: 'bg-green-600', lessons: [
    { id: 'l07', title: 'Lição 7: BA, BE', type: 'Leitura', points: 30 },
  ]},
];

const REWARDS_MOCK = [
  { id: 'r01', name: 'Aprendiz das Vogais', condition: 'Completar Lição 3', icon: Star },
  { id: 'r02', name: 'Mestre da Escrita', condition: 'Completar Lição 5', icon: Type },
  { id: 'r03', name: 'Foco Total', condition: 'Acumular 100 pontos', icon: Target },
  { id: 'r04', name: 'Progresso Rápido', condition: 'Completar Lição 6', icon: Zap },
  { id: 'r05', name: 'Concluiu a Unidade', condition: 'Completar Lição 7', icon: GraduationCap },
];

const getTitleByPoints = (points) => {
  if (points >= 250) return 'Leitor Fluente';
  if (points >= 150) return 'Leitor Nível 2';
  if (points >= 50) return 'Escritor Iniciante';
  return 'Aprendiz';
};

// --- COMPONENTES DA UI ---

const Button = ({ children, onClick, className = '', disabled = false }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`w-full py-3 px-4 text-white font-bold rounded-lg transition duration-300 transform hover:scale-[1.02] ${
      disabled ? 'bg-gray-400 dark:bg-gray-600 cursor-not-allowed' : 'bg-red-500 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700 shadow-lg'
    } ${className}`}
  >
    {children}
  </button>
);

const Card = ({ children, className = '' }) => (
  <div className={`bg-white dark:bg-gray-800 p-6 rounded-xl shadow-xl ${className}`}>
    {children}
  </div>
);

const LoadingSpinner = () => (
  <div className="flex justify-center items-center py-10">
    <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
    <span className="ml-3 text-gray-600 dark:text-gray-400">Carregando dados...</span>
  </div>
);

// Componente para a tela de Login/Cadastro simulada 
const LoginScreen = ({ setScreen, db, userId }) => {
  const [authMode, setAuthMode] = useState('login'); // 'login' ou 'register'
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState(''); // Novo campo para Cadastro

  // Simulação de login
  const handleCpfLogin = (e) => {
    e.preventDefault();
    if (cpf.length === 11 && password.length >= 4) {
      setScreen('home'); // Simula login de sucesso
    } else {
      console.log('Login falhou. Use um CPF/Senha de demonstração válido.');
    }
  };

  // Simulação de cadastro (RF01)
  const handleRegister = async (e) => {
    e.preventDefault();
    if (cpf.length === 11 && password.length >= 4 && name.trim().length > 2 && db && userId) {
      
      // Simula o registro no Firestore (atualiza o campo 'name' no documento de progresso
      // que foi criado na inicialização de forma anônima)
      const userRef = doc(db, 'artifacts', appId, 'users', userId, 'progress', 'data');
      try {
        await updateDoc(userRef, { name: name.trim() });
        console.log("Cadastro simulado e nome atualizado!");
        setScreen('home'); // Simula cadastro de sucesso e redireciona
      } catch (e) {
        console.error("Erro ao simular cadastro (atualizar nome):", e);
      }

    } else {
      console.log('Cadastro falhou. Preencha todos os campos (Nome > 2, CPF 11 dígitos, Senha > 4).');
    }
  };


  if (authMode === 'register') {
    return (
      <Card className="max-w-md mx-auto mt-20 text-center border-t-4 border-red-600">
        <h1 className="text-3xl font-extrabold text-gray-800 dark:text-white mb-2">Criar sua Conta</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-8">Preencha seus dados para começar a aprender.</p>

        <form onSubmit={handleRegister} className="space-y-4">
          
          <div className="relative">
            <Mail className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Seu Nome Completo"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-3 pl-10 border border-gray-300 dark:border-gray-600 dark:bg-gray-900 dark:text-white rounded-lg focus:ring-red-500 focus:border-red-500"
              required
            />
          </div>

          <div className="relative">
            <User className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="CPF (apenas números)"
              value={cpf}
              onChange={(e) => setCpf(e.target.value)}
              className="w-full p-3 pl-10 border border-gray-300 dark:border-gray-600 dark:bg-gray-900 dark:text-white rounded-lg focus:ring-red-500 focus:border-red-500"
              maxLength="11"
              required
            />
          </div>
          <div className="relative">
            <Key className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="password"
              placeholder="Crie sua Senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 pl-10 border border-gray-300 dark:border-gray-600 dark:bg-gray-900 dark:text-white rounded-lg focus:ring-red-500 focus:border-red-500"
              required
            />
          </div>
          
          <Button type="submit" className="bg-red-500 hover:bg-red-600">
            Criar Conta e Começar
          </Button>
        </form>

        <button onClick={() => setAuthMode('login')} className="mt-4 text-sm text-blue-600 dark:text-blue-400 hover:underline">
          Já tem conta? Voltar para o Login
        </button>
      </Card>
    );
  }

  // Visualização de Login
  return (
    <Card className="max-w-md mx-auto mt-20 text-center border-t-4 border-blue-600">
      <h1 className="text-3xl font-extrabold text-gray-800 dark:text-white mb-2">Acesse sua conta</h1>
      <p className="text-gray-500 dark:text-gray-400 mb-8">Utilize seu CPF ou o Login Único gov.br.</p>
      
      {/* Opção 1: Login gov.br (Recomendado/Demo) */}
      <Button 
        onClick={() => setScreen('home')} 
        className="mb-6 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
      >
        <span className="font-extrabold">Entrar com gov.br</span>
      </Button>
      
      <div className="flex items-center justify-center space-x-2 mb-6">
        <div className="h-px w-full bg-gray-300 dark:bg-gray-600"></div>
        <span className="text-gray-500 dark:text-gray-400 text-sm font-semibold">ou</span>
        <div className="h-px w-full bg-gray-300 dark:bg-gray-600"></div>
      </div>
      
      {/* Opção 2: Login com CPF/Senha */}
      <form onSubmit={handleCpfLogin} className="space-y-4">
        <div className="relative">
          <User className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="CPF (apenas números)"
            value={cpf}
            onChange={(e) => setCpf(e.target.value)}
            className="w-full p-3 pl-10 border border-gray-300 dark:border-gray-600 dark:bg-gray-900 dark:text-white rounded-lg focus:ring-blue-500 focus:border-blue-500"
            maxLength="11"
            required
          />
        </div>
        <div className="relative">
          <Key className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="password"
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 pl-10 border border-gray-300 dark:border-gray-600 dark:bg-gray-900 dark:text-white rounded-lg focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </div>
        
        <Button type="submit" className="bg-red-500 hover:bg-red-600">
          Entrar com CPF
        </Button>
      </form>

      <div className="mt-4 flex justify-between text-sm">
        <button className="text-red-500 hover:underline">
          Esqueceu sua senha?
        </button>
        <button onClick={() => setAuthMode('register')} className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">
          Criar Conta
        </button>
      </div>


      <p className="mt-6 text-xs text-gray-400">
        Esta tela simula o requisito de autenticação (RF01).
      </p>
    </Card>
  );
};

// Componente para o Sistema de Recompensas
const RewardsPanel = ({ userProgress }) => (
  <Card className="col-span-1 border-t-4 border-yellow-500">
    <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
      <Trophy className="w-5 h-5 mr-2 text-yellow-500" /> Minhas Conquistas
    </h2>
    <div className="flex justify-between items-center mb-4 border-b dark:border-gray-700 pb-4">
      <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">Título:</p>
      <span className="text-xl font-extrabold text-red-500">{getTitleByPoints(userProgress.points)}</span>
    </div>
    <div className="flex justify-between items-center mb-4">
      <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">Pontos:</p>
      <span className="text-xl font-extrabold text-blue-600">{userProgress.points}</span>
    </div>
    
    <h3 className="text-base font-bold text-gray-700 dark:text-gray-200 mt-6 mb-3 border-b dark:border-gray-700 pb-1">Badges</h3>
    <div className="space-y-3">
      {REWARDS_MOCK.map(reward => {
        const IconComponent = reward.icon;
        const isEarned = userProgress.rewards.includes(reward.id);
        return (
          <div
            key={reward.id}
            className={`flex items-center p-3 rounded-lg transition duration-300 ${
              isEarned ? 'bg-yellow-50 dark:bg-yellow-900/30 border-l-4 border-yellow-500' : 'bg-gray-50 dark:bg-gray-700 opacity-60'
            }`}
          >
            <IconComponent className={`w-5 h-5 mr-3 ${isEarned ? 'text-yellow-600' : 'text-gray-400'}`} />
            <div className='flex-grow'>
              <p className={`font-semibold ${isEarned ? 'text-gray-800 dark:text-white' : 'text-gray-400 dark:text-gray-500'}`}>
                {reward.name}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{reward.condition}</p>
            </div>
            {isEarned && (
              <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
            )}
          </div>
        );
      })}
    </div>
  </Card>
);

// Componente para a Trilha Recomendada
const RecommendedTrack = ({ userProgress }) => {
  const points = userProgress.points;
  const completed = userProgress.completedLessons.length;
  let recommendation = {
    title: 'Introdução',
    description: 'Comece pelas primeiras lições para entender o básico das vogais.',
    icon: Home,
    color: 'text-blue-500',
  };

  // Lógica de Recomendação Simulada (IA Básica)
  if (completed >= 7) {
    recommendation = {
      title: 'Prática de Revisão',
      description: 'Você está no nível avançado! Revise o alfabeto e foque em sílabas complexas.',
      icon: GraduationCap,
      color: 'text-green-500',
    };
  } else if (points > 50 && completed < 5) {
     recommendation = {
      title: 'Foco em Escrita',
      description: 'Identificamos necessidade de prática nas lições de escrita. Continue Lição 2 e 5.',
      icon: Type,
      color: 'text-red-500',
    };
  } else if (completed >= 3) {
    recommendation = {
      title: 'Avançar para Unidade 2',
      description: 'Você dominou as vogais! É hora de começar o alfabeto e as consoantes.',
      icon: Zap,
      color: 'text-yellow-500',
    };
  }

  return (
    <Card className="col-span-3 lg:col-span-2 border-t-4 border-red-500">
      <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-3 flex items-center">
        <Shield className="w-5 h-5 mr-2 text-red-500" /> Trilha de Aprendizado Recomendada
      </h3>
      <div className="flex items-center space-x-4 p-4 border dark:border-gray-700 rounded-lg bg-red-50 dark:bg-red-900/30">
        <recommendation.icon className={`w-10 h-10 flex-shrink-0 ${recommendation.color}`} />
        <div className="flex-grow">
          <p className="font-extrabold text-lg text-red-700 dark:text-red-400">{recommendation.title}</p>
          <p className="text-gray-600 dark:text-gray-300 text-sm">{recommendation.description}</p>
        </div>
        <ArrowRight className={`w-5 h-5 ${recommendation.color}`} />
      </div>
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        *Recomendação baseada no sistema de feedback inteligente (erros, acertos e progresso).
      </p>
    </Card>
  );
};

// Componente principal do Dashboard
const HomeScreen = ({ userProgress, selectLesson, db, userId }) => {
  const LessonsCompleted = useMemo(() => userProgress.completedLessons.length, [userProgress]);

  // --- Estado para edição de nome ---
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(userProgress.name);

  // --- Função para salvar o nome ---
  const handleNameSave = async () => {
    if (tempName.trim() === '' || tempName.trim() === userProgress.name) {
      setIsEditingName(false);
      setTempName(userProgress.name);
      return;
    }
    if (!db || !userId) return;

    const userRef = doc(db, 'artifacts', appId, 'users', userId, 'progress', 'data');
    try {
      await updateDoc(userRef, { name: tempName.trim() });
      setIsEditingName(false);
      console.log("Nome do usuário atualizado!");
    } catch (e) {
      console.error("Erro ao atualizar o nome:", e);
    }
  };

  // Função de renderização para uma Lição individual
  const LessonItem = ({ lesson, unitColor }) => {
    const isCompleted = userProgress.completedLessons.includes(lesson.id);
    const isLocked = !isCompleted && LessonsCompleted < (parseInt(lesson.id.slice(1)) - 1);

    const handleClick = () => {
      if (!isLocked) {
        selectLesson(lesson);
      }
    };

    return (
      <div
        onClick={handleClick}
        className={`flex items-center p-4 rounded-lg cursor-pointer transition duration-300 ${
          isCompleted 
            ? 'bg-green-50 dark:bg-green-900/30 hover:bg-green-100 dark:hover:bg-green-900/50' 
            : isLocked 
              ? 'bg-gray-100 dark:bg-gray-700 opacity-60 cursor-not-allowed' 
              : 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
        }`}
      >
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg mr-4 ${unitColor}`}
          title={lesson.type}
        >
          <BookOpen className="w-5 h-5" />
        </div>
        <div className='flex-grow'>
          <p className="font-semibold text-gray-800 dark:text-white">{lesson.title}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Pontuação: {lesson.points} pts</p>
        </div>
        <div className="ml-auto">
          {isCompleted && (
            <Check className="w-6 h-6 text-green-600 dark:text-green-400" title="Completo" />
          )}
          {isLocked && (
            <Lock className="w-6 h-6 text-gray-400" title="Bloqueado" />
          )}
          {!isCompleted && !isLocked && (
            <span className="text-red-500 dark:text-red-400 text-xl font-bold" title="Iniciar">
              ▶
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="p-8">
      <div className="grid grid-cols-3 gap-8">
        
        <RewardsPanel userProgress={userProgress} />

        <Card className="col-span-2 border-t-4 border-blue-600">
          
          {/* --- Seção de Edição de Nome --- */}
          <div className="flex justify-between items-center mb-3">
            {!isEditingName ? (
              <h2 className="text-2xl font-extrabold text-gray-800 dark:text-white">
                Bem-vindo(a), <span className="text-blue-600 dark:text-blue-400">{userProgress.name}</span>
              </h2>
            ) : (
              // Modo de Edição
              <div className="flex-grow flex space-x-2">
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  className="w-full p-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-900 dark:text-white rounded-lg focus:ring-blue-500 focus:border-blue-500 text-2xl font-extrabold"
                />
                <button 
                  onClick={handleNameSave}
                  className="p-2 bg-green-500 hover:bg-green-600 text-white rounded-lg"
                  title="Salvar Nome"
                >
                  <Check className="w-5 h-5" />
                </button>
              </div>
            )}
            
            {!isEditingName && (
              <button 
                onClick={() => {
                  setIsEditingName(true);
                  setTempName(userProgress.name); // Sincroniza o tempName com o nome atual
                }} 
                className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                title="Editar Nome"
              >
                <Edit className="w-5 h-5" />
              </button>
            )}
          </div>
          {/* --- Fim da Seção de Edição --- */}

          <p className="text-lg text-gray-600 dark:text-gray-300 mb-6 border-b dark:border-gray-700 pb-4">
            Acompanhe suas Lições ({LessonsCompleted} completadas)
          </p>

          <RecommendedTrack userProgress={userProgress} />

          <h3 className="text-xl font-bold text-gray-700 dark:text-gray-200 mb-4 mt-8">Módulos do Curso</h3>

          <div className="space-y-6">
            {UNIDADES_MOCK.map((unit) => (
              <details
                key={unit.id}
                open={unit.id === 'u01'} // Abre a primeira por padrão
                className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg shadow-inner"
              >
                <summary className={`font-extrabold text-lg cursor-pointer flex items-center ${unit.color.replace('bg-', 'text-')}`}>
                  {unit.title}
                </summary>
                <div className="mt-4 space-y-3 pl-4 border-l ml-3 dark:border-gray-600">
                  {unit.lessons.map((lesson) => (
                    <LessonItem key={lesson.id} lesson={lesson} unitColor={unit.color} />
                  ))}
                </div>
              </details>
            ))}
          </div>
        </Card>
      </div>
      <p className="mt-8 text-xs text-gray-400 dark:text-gray-500 text-center">
        ID do Usuário: {userId} | App ID: {appId}
      </p>
    </div>
  );
};

// Componente da Lição Interativa
// --- NOVA VERSÃO: COMPONENTE DA LIÇÃO (Montar Palavras) ---
const LessonScreen = ({ lesson, goBack, userProgress, db, userId }) => {
  const [userAnswer, setUserAnswer] = useState([]); // Letras que o aluno já escolheu
  const [shuffledLetters, setShuffledLetters] = useState([]); // Letras disponíveis embaralhadas
  const [feedback, setFeedback] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const isCompleted = false;

  // Define a palavra correta
  const correctWord = useMemo(() => {
    if (lesson.id === 'l01') return 'ABACAXI';
    if (lesson.id === 'l02') return 'ESCOLA';
    if (lesson.id === 'l03') return 'INDIO';
    if (lesson.id === 'l04') return 'BONECA';
    if (lesson.id === 'l05') return 'FOCA';
    if (lesson.id === 'l06') return 'CASA';
    if (lesson.id === 'l07') return 'BALA';
    return 'TESTE';
  }, [lesson]);

  const lessonContent = useMemo(() => {
    // Mapeamento das imagens locais
    // IMPORTANTE: Verifique se a extensão é .jpg ou .png e ajuste aqui!
    const contentMap = {
      'l01': { img: '/img/abacaxi.jpg', prompt: 'Monte a palavra: ABACAXI' },
      'l02': { img: '/img/escola.jpg', prompt: 'Onde estudamos? (ESCOLA)' },
      'l03': { img: '/img/indio.jpg', prompt: 'Quem é o habitante nativo? (INDIO)' },
      'l04': { img: '/img/boneca.jpg', prompt: 'Brinquedo comum: (BONECA)' },
      'l05': { img: '/img/foca.jpg', prompt: 'Animal marinho: (FOCA)' },
      'l06': { img: '/img/casa.jpg', prompt: 'Lugar onde moramos: (CASA)' },
      'l07': { img: '/img/bala.jpg', prompt: 'Doce gostoso: (BALA)' },
    };
    
    const data = contentMap[lesson.id];

    if (data) {
        return { src: data.img, prompt: data.prompt };
    }
    
    // Imagem padrão caso falte alguma
    return { src: 'https://placehold.co/600x300?text=Sem+Imagem', prompt: 'Monte a palavra correta:' };
  }, [lesson]);

  // Prepara as letras embaralhadas quando a lição carrega
  useEffect(() => {
    const letters = correctWord.split('').map((char, index) => ({
      id: `${char}-${index}`, // ID único para letras repetidas
      char: char
    }));
    
    // Embaralha as letras
    const shuffled = [...letters].sort(() => Math.random() - 0.5);
    
    setShuffledLetters(shuffled);
    setUserAnswer([]);
    setFeedback(null);
  }, [correctWord]);

  // Ação: Clicar em uma letra disponível (vai para a resposta)
  const handleSelectLetter = (letterObj) => {
    if (isProcessing || isCompleted) return;
    setShuffledLetters(prev => prev.filter(l => l.id !== letterObj.id));
    setUserAnswer(prev => [...prev, letterObj]);
    setFeedback(null); // Limpa erro anterior ao tentar de novo
  };

  // Ação: Clicar em uma letra na resposta (volta para o banco)
  const handleDeselectLetter = (letterObj) => {
    if (isProcessing || isCompleted) return;
    setUserAnswer(prev => prev.filter(l => l.id !== letterObj.id));
    setShuffledLetters(prev => [...prev, letterObj]);
  };

  // Função para salvar o progresso (igual à anterior)
  const saveProgress = useCallback(async (isCorrect) => {
    if (!db || !userId) return;
    const userRef = doc(db, 'artifacts', appId, 'users', userId, 'progress', 'data');
    const newPoints = isCorrect ? userProgress.points + lesson.points : userProgress.points;
    const newCompletedLessons = isCorrect && !userProgress.completedLessons.includes(lesson.id)
      ? [...userProgress.completedLessons, lesson.id] : userProgress.completedLessons;
    
    try {
      await updateDoc(userRef, {
        points: newPoints,
        completedLessons: newCompletedLessons,
        level: Math.floor(newPoints / 50) + 1
      });
    } catch (e) { console.error("Erro ao salvar", e); }
  }, [db, userId, userProgress, lesson]);

  // Validação da resposta
  const handleCorrection = async () => {
    const currentWord = userAnswer.map(l => l.char).join('');
    
    if (currentWord.length !== correctWord.length) {
      setFeedback({ type: 'error', message: 'Ainda faltam letras!' });
      return;
    }

    setIsProcessing(true);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Suspense

    if (currentWord === correctWord) {
      setFeedback({ type: 'success', message: `Parabéns! Você escreveu ${correctWord}!` });
      await saveProgress(true);
    } else {
      setFeedback({ type: 'error', message: 'Ops! Alguma letra está fora do lugar. Tente trocar.' });
    }
    setIsProcessing(false);
  };

  return (
    <Card className="max-w-3xl mx-auto mt-10 border-t-4 border-blue-600">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-extrabold text-gray-800 dark:text-white">{lesson.title}</h1>
        <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">
          {lesson.points} Pts
        </span>
      </div>

      {/* Imagem da Lição */}
      <div className="mb-6 rounded-xl overflow-hidden shadow-md h-48 bg-gray-200">
        <img src={lessonContent.src} className="w-full h-full object-cover" alt="Lição" />
      </div>

      <p className="text-center text-lg text-gray-600 dark:text-gray-300 mb-4 font-medium">
        {lessonContent.prompt}
      </p>

      {/* ÁREA DE RESPOSTA (Onde as letras caem) */}
      <div className="bg-gray-100 dark:bg-gray-700 p-6 rounded-xl mb-6 min-h-[100px] flex flex-wrap justify-center gap-2 border-2 border-dashed border-gray-300 dark:border-gray-600">
        {userAnswer.length === 0 && (
          <span className="text-gray-400 text-sm self-center">Toque nas letras abaixo para montar a palavra</span>
        )}
        {userAnswer.map((letter) => (
          <button
            key={letter.id}
            onClick={() => handleDeselectLetter(letter)}
            className="w-12 h-12 bg-blue-600 text-white rounded-lg text-2xl font-bold shadow-lg transform hover:scale-110 transition active:scale-95"
          >
            {letter.char}
          </button>
        ))}
      </div>

      {/* ÁREA DAS LETRAS (Teclado embaralhado) */}
      <div className="flex flex-wrap justify-center gap-3 mb-8">
        {shuffledLetters.map((letter) => (
          <button
            key={letter.id}
            onClick={() => handleSelectLetter(letter)}
            className="w-14 h-14 bg-white dark:bg-gray-800 border-2 border-blue-200 dark:border-gray-600 text-blue-600 dark:text-blue-300 rounded-xl text-2xl font-bold shadow-sm hover:border-blue-500 hover:bg-blue-50 transition transform hover:-translate-y-1"
          >
            {letter.char}
          </button>
        ))}
      </div>

      {/* Feedback Message */}
      {feedback && (
        <div className={`p-4 rounded-lg mb-6 text-center font-bold ${
          feedback.type === 'success' 
            ? 'bg-green-100 text-green-700 border border-green-400' 
            : 'bg-red-100 text-red-700 border border-red-400'
        }`}>
          {feedback.message}
        </div>
      )}

      {/* Botões de Ação */}
      <div className="flex space-x-4">
        <button onClick={goBack} className="flex-1 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-white rounded-lg font-bold">
          Voltar
        </button>
        
        {!isCompleted && (
          <Button 
            onClick={handleCorrection} 
            disabled={isProcessing || userAnswer.length === 0}
            className="flex-1"
          >
            {isProcessing ? 'Verificando...' : 'Conferir Resposta'}
          </Button>
        )}
        
        {isCompleted && (
          <div className="flex-1 bg-green-500 text-white flex items-center justify-center rounded-lg font-bold">
            Lição Completa! <Check className="ml-2" />
          </div>
        )}
      </div>
    </Card>
  );
};

// --- COMPONENTE PRINCIPAL ---

const App = () => {
  const { db, userId, isAuthReady } = useFirebaseSetup();
  const [currentScreen, setCurrentScreen] = useState('login'); // 'login', 'home', 'lesson'
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [userProgress, setUserProgress] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(false); 

  // Efeito para aplicar a classe 'dark' ao body
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Define a tela e lição para navegação
  const selectLesson = (lesson) => {
    setSelectedLesson(lesson);
    setCurrentScreen('lesson');
  };

  const goHome = () => {
    setSelectedLesson(null);
    setCurrentScreen('home');
  };

  // 1. Carregar/Salvar Progresso Inicial 
  useEffect(() => {
    // Apenas tenta a operação se estiver pronto e o ID do usuário for válido (autenticado)
    if (!db || !userId || !isAuthReady) return;

    const userDocRef = doc(db, 'artifacts', appId, 'users', userId, 'progress', 'data');

    // Funções de inicialização
    const initializeUser = async () => {
      // Dados iniciais (nome, nível)
      const initialData = {
        name: 'Aluno Demo', 
        points: 0, 
        level: 1, 
        completedLessons: [], 
        rewards: [], 
        userId: userId 
      };

      try {
        await setDoc(userDocRef, initialData, { merge: true });
        console.log("Documento de progresso inicializado.");
      } catch (e) {
        console.error("Erro ao configurar dados iniciais:", e);
      }
    };

    // 2. Listener de tempo real (onSnapshot)
    const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setUserProgress({
          name: data.name,
          points: data.points || 0,
          level: data.level || 1,
          completedLessons: data.completedLessons || [],
          rewards: data.rewards || [],
        });

        // CORREÇÃO APLICADA: Usamos a função de atualização de estado para garantir que só saímos da tela
        // de login se o estado anterior for 'login', ignorando atualizações subsequentes do progresso.
        setCurrentScreen(prevScreen => {
            if (prevScreen === 'login') {
                return 'home';
            }
            return prevScreen;
        });

      } else {
        console.log("Dados de progresso não encontrados. Inicializando...");
        initializeUser();
      }
    }, (error) => {
      console.error("Erro no listener de progresso:", error);
    });

    // A dependência 'currentScreen' foi removida. O efeito só re-executará com db/userId/isAuthReady.
    return () => unsubscribe();
  }, [db, userId, isAuthReady]); 

  // Renderiza o conteúdo com base no estado
  const renderScreen = () => {
    if (!isAuthReady) {
      return <LoadingSpinner />;
    }

    if (currentScreen === 'login') {
      if (userId && !userProgress) {
        return <LoadingSpinner />;
      }
      // Passa as dependências para LoginScreen para permitir o registro simulado
      return <LoginScreen setScreen={setCurrentScreen} db={db} userId={userId} />;
    }

    if (!userProgress) {
        return <LoadingSpinner />;
    }

    if (currentScreen === 'home') {
      return (
        <HomeScreen 
          userProgress={userProgress} 
          selectLesson={selectLesson} 
          db={db} 
          userId={userId} 
        />
      );
    }

    if (currentScreen === 'lesson' && selectedLesson) {
      return (
        <LessonScreen 
          lesson={selectedLesson} 
          goBack={goHome} 
          userProgress={userProgress} 
          db={db} 
          userId={userId} 
        />
      );
    }

    return <div className="text-center mt-20 text-red-500">Erro: Tela ou lição não encontrada.</div>;
  };

  return (
    <div className={`min-h-screen font-sans ${isDarkMode ? 'dark bg-gray-900' : 'bg-gray-100'}`}>
      {/* Barra superior de Acesso (gov.br style) */}
      <div className="bg-blue-800 dark:bg-blue-950 text-white text-sm py-2 px-6 shadow-xl">
        <div className="container mx-auto flex justify-between items-center">
          <p className="font-semibold">gov.br</p>
          <div className="flex items-center space-x-4">
            <button className="hover:underline">Acessibilidade</button>
            <button className="hover:underline">Órgãos do Governo</button>
          </div>
        </div>
      </div>
      
      {/* Cabeçalho Principal (gov.br MEC Style) */}
      <header className="bg-white dark:bg-gray-800 shadow-lg p-4">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center">
            <h1 className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 mr-4">Alfabetize</h1>
            <span className="text-gray-500 dark:text-gray-400 text-sm border-l pl-4 hidden sm:block">Ministério da Educação - Demo</span>
          </div>
          <div className="flex items-center space-x-4">
            <nav className="space-x-4 text-gray-600 dark:text-gray-300 hidden md:flex">
              <button onClick={() => setCurrentScreen('home')} className="hover:text-red-500 dark:hover:text-red-400 transition flex items-center font-semibold">
                <Home className="w-4 h-4 mr-1" /> Início
              </button>
              <button className="hover:text-red-500 dark:hover:text-red-400 transition flex items-center font-semibold">
                <Users className="w-4 h-4 mr-1" /> Comunidade
              </button>
            </nav>
            <button 
              onClick={() => setIsDarkMode(prev => !prev)}
              className="p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
              title={isDarkMode ? 'Modo Claro' : 'Modo Escuro'}
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button onClick={() => setCurrentScreen('login')} className="bg-red-500 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold transition duration-200 shadow-md">
              Sair
            </button>
          </div>
        </div>
      </header>
      <main className="container mx-auto pb-10">
        {renderScreen()}
      </main>
    </div>
  );
};

export default App;