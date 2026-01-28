
import React, { useState, useEffect } from 'react';
import { Document, QuizQuestion } from '../types';
import { GlassCard } from './common/GlassCard';
import { generateQuiz } from '../services/geminiService';

interface StudyModuleProps {
  document: Document;
  onFinish: (score: number) => void;
  onCancel: () => void;
}

export const StudyModule: React.FC<StudyModuleProps> = ({ document, onFinish, onCancel }) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const quiz = await generateQuiz(document.content);
        setQuestions(quiz);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, [document]);

  const handleAnswerSelect = (index: number) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(index);
    if (index === questions[currentIndex].correctAnswer) {
      setScore(prev => prev + 1);
    }
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedAnswer(null);
    } else {
      setIsFinished(true);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-500 font-medium">Generating AI Quiz for "{document.title}"...</p>
      </div>
    );
  }

  if (isFinished) {
    return (
      <GlassCard className="text-center py-10">
        <div className="text-6xl mb-4">🎓</div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Module Complete!</h2>
        <p className="text-slate-500 mb-6">You scored {score} out of {questions.length}</p>
        <div className="flex gap-4 justify-center">
          <button 
            onClick={() => onFinish(score)}
            className="bg-indigo-600 text-white px-8 py-2 rounded-xl font-bold shadow-lg shadow-indigo-100"
          >
            Claim Rewards
          </button>
        </div>
      </GlassCard>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex justify-between items-center px-2">
         <span className="text-xs font-black text-indigo-600 uppercase tracking-widest">Question {currentIndex + 1} / {questions.length}</span>
         <button onClick={onCancel} className="text-slate-400 hover:text-slate-600 text-sm">Exit Study</button>
      </div>

      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
        <div 
          className="bg-indigo-600 h-full transition-all duration-300" 
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      <GlassCard className="space-y-6">
        <h3 className="text-xl font-bold text-slate-800">{currentQ.question}</h3>
        
        <div className="space-y-3">
          {currentQ.options.map((opt, i) => {
            const isCorrect = i === currentQ.correctAnswer;
            const isSelected = i === selectedAnswer;
            const showResult = selectedAnswer !== null;

            return (
              <button
                key={i}
                disabled={showResult}
                onClick={() => handleAnswerSelect(i)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 flex items-center justify-between ${
                  showResult 
                    ? isCorrect 
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800' 
                      : isSelected 
                        ? 'bg-rose-50 border-rose-500 text-rose-800' 
                        : 'bg-white border-slate-100 text-slate-400 opacity-50'
                    : 'bg-white border-slate-100 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                }`}
              >
                <span className="font-medium">{opt}</span>
                {showResult && isCorrect && <span className="text-emerald-500 font-bold">✓</span>}
                {showResult && isSelected && !isCorrect && <span className="text-rose-500 font-bold">✗</span>}
              </button>
            );
          })}
        </div>

        {selectedAnswer !== null && (
          <div className="bg-slate-50 p-4 rounded-xl animate-in fade-in slide-in-from-top-2">
            <p className="text-xs font-bold text-indigo-600 uppercase mb-1">Explanation</p>
            <p className="text-sm text-slate-600 leading-relaxed">{currentQ.explanation}</p>
            <button 
              onClick={nextQuestion}
              className="mt-4 w-full bg-indigo-600 text-white py-3 rounded-xl font-bold shadow-md"
            >
              {currentIndex === questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
            </button>
          </div>
        )}
      </GlassCard>
    </div>
  );
};
