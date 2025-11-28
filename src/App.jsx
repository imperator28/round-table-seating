import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, 
  Upload, 
  AlertCircle, 
  CheckCircle2, 
  Shuffle, 
  GripVertical,
  Table as TableIcon,
  Settings2,
  Sparkles,
  X,
  Maximize2,
  Edit3,
  Trash2,
  UserPlus,
  PlayCircle,
  FileText,
  List,
  LayoutGrid
} from 'lucide-react';

// Default CSV Data
const DEFAULT_CSV_DATA = `Gender,,蔡天澄,杨珖,李炜俊,周彭浩然,盛煜棋,钱济宇,郑懿帅,花汉邦,孙千美,傅世远,张逸扬,耿祺极,朱吟萱,鲁泽萱,朱骏达,韩新铭,苑安琪,许恬,蔡依伶,雷媛媛,陈聿珊,陈静怡,王紫阳
Boy,蔡天澄,,,,,,,,,,,,,,,,,,,,,,,
Boy,杨珖,,,,,,,,,,,,,,,,,,,,,,,
Boy,李炜俊,,,,,,,,,,,,,,,,,,,,,,,
Boy,周彭浩然,,,,,,,,,,,,,,,,,,,,,,,
Boy,盛煜棋,,,,,,,,,,,,,,,,,,,,,,,
Boy,钱济宇,,,,,,,x,,,x,,,,,,,,,,,,,
Girl,郑懿帅,,,,,,,,x,x,,x,,x,,,,,,,,,,
Boy,花汉邦,,,,,,,,,,x,,,,,,,,,,,,,
Girl,孙千美,,,,,,,,,,x,,,,,,,,,,,,,
Girl,傅世远,,,,,,,,,,,,,,,,,,,,,,,
Girl,张逸扬,,,,,,,,,,,,,,,,,,,,,,,
Boy,耿祺极,,,,,,,,,,,,,,,,,,,,,,,
Girl,朱吟萱,,,,,,,,,,,,,,,,,x,,,,,,
Girl,鲁泽萱,,,,,,,,,,,,,,,,,,,,,x,,
Boy,朱骏达,,,,,,,,,,,,,,,,,,,,,,,
Boy,韩新铭,,,,,,,,,,,,,,,,,,,,,,,
Girl,苑安琪,,,,,,,,,,,,,,,,,,x,,,x,,
Girl,许恬,,,,,,,,,,,,,,,,,,,,,,,
Girl,蔡依伶,,,,,,,,,,,,,,,,,,,,,,,
Girl,雷媛媛,,,,,,,,,,,,,,,,,,,,,,,
Girl,陈聿珊,,,,,,,,,,,,,,,,,,,,,,,
Girl,陈静怡,,,,,,,,,,,,,,,,,,,,,,,
Girl,王紫阳,,,,,,,,,,,,,,,,,,,,,,,`;

const RoundTableApp = () => {
  // --- App Mode State ---
  const [hasStarted, setHasStarted] = useState(false);
  const [startScratchCount, setStartScratchCount] = useState(8);
  
  // Mobile View State ('list' or 'table')
  const [activeTab, setActiveTab] = useState('list');

  // --- Data State ---
  const [numPeople, setNumPeople] = useState(8);
  const [names, setNames] = useState([]);
  const [genders, setGenders] = useState([]); // 'M' or 'F'
  const [matrix, setMatrix] = useState([]);
  
  // arrangement: Real state of the order
  const [arrangement, setArrangement] = useState([]);
  
  // Dragging State
  const [draggedSeatIndex, setDraggedSeatIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null); 

  const [enforceGenderBalance, setEnforceGenderBalance] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  
  // Modal State
  const [showMatrixModal, setShowMatrixModal] = useState(false);

  // --- Initialization Logic ---
  const handleStartDemo = () => {
    parseCSV(DEFAULT_CSV_DATA);
    setHasStarted(true);
  };

  const handleStartFresh = () => {
    const n = Math.max(3, parseInt(startScratchCount) || 8);
    setNumPeople(n);
    
    const newNames = Array.from({ length: n }, (_, i) => `Guest ${i + 1}`);
    const newGenders = Array.from({ length: n }, (_, i) => i % 2 === 0 ? 'M' : 'F');
    const newMatrix = Array.from({ length: n }, () => Array(n).fill(false));
    const newArrangement = Array.from({ length: n }, (_, i) => i);

    setNames(newNames);
    setGenders(newGenders);
    setMatrix(newMatrix);
    setArrangement(newArrangement);
    setHasStarted(true);
  };

  useEffect(() => {
    if (!hasStarted) return;
    if (names.length === numPeople) return;

    const newNames = Array.from({ length: numPeople }, (_, i) => names[i] || `Guest ${i + 1}`);
    const newGenders = Array.from({ length: numPeople }, (_, i) => genders[i] || (i % 2 === 0 ? 'M' : 'F'));
    
    const newMatrix = Array.from({ length: numPeople }, (_, r) => 
      Array.from({ length: numPeople }, (_, c) => {
        if (matrix && r < matrix.length && matrix[r] && c < matrix[r].length) {
            return matrix[r][c];
        }
        return false;
      })
    );

    const newArrangement = Array.from({ length: numPeople }, (_, i) => i);

    setNames(newNames);
    setGenders(newGenders);
    setMatrix(newMatrix);
    setArrangement(newArrangement);
  }, [numPeople, hasStarted]);

  // --- Logic Helpers ---
  const isProblematicPosition = (seatIdx1, seatIdx2, total) => {
    if (seatIdx1 === seatIdx2) return false;
    const dist = Math.abs(seatIdx1 - seatIdx2);
    const circularDist = Math.min(dist, total - dist);
    if (circularDist === 1) return true;

    const exactOpposite = total / 2;
    const rangeTolerance = 1.0; 
    if (circularDist >= exactOpposite - rangeTolerance && circularDist <= exactOpposite + rangeTolerance) {
      return true;
    }
    return false;
  };

  const getVisualArrangement = () => {
    if (draggedSeatIndex === null || dragOverIndex === null || draggedSeatIndex === dragOverIndex) {
      return arrangement;
    }
    const tempArrangement = [...arrangement];
    const [movedPerson] = tempArrangement.splice(draggedSeatIndex, 1);
    tempArrangement.splice(dragOverIndex, 0, movedPerson);
    return tempArrangement;
  };

  const visualArrangement = getVisualArrangement();

  const getViolatingSeats = (currentArr) => {
    const violatingSeats = new Set();
    if (!currentArr || !matrix || matrix.length === 0) return violatingSeats;
    const count = currentArr.length;

    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const personA = currentArr[i];
        const personB = currentArr[j];

        if (personA !== undefined && personB !== undefined && matrix[personA] && matrix[personA][personB]) {
          if (isProblematicPosition(i, j, count)) {
            violatingSeats.add(i);
            violatingSeats.add(j);
          }
        }
      }
    }

    if (enforceGenderBalance) {
        for (let i = 0; i < count; i++) {
            const pIdx1 = currentArr[i];
            const pIdx2 = currentArr[(i + 1) % count];
            if (genders[pIdx1] === genders[pIdx2]) {
                violatingSeats.add(i);
                violatingSeats.add((i + 1) % count);
            }
        }
    }

    return violatingSeats;
  };

  const violatingSeats = getViolatingSeats(visualArrangement);

  const calculateScore = (currentArr) => {
    let score = 0;
    const count = currentArr.length;
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const personA = currentArr[i];
        const personB = currentArr[j];
        if (matrix[personA] && matrix[personA][personB]) {
          if (isProblematicPosition(i, j, count)) score += 10; 
        }
      }
    }
    if (enforceGenderBalance) {
        for (let i = 0; i < count; i++) {
            const pIdx1 = currentArr[i];
            const pIdx2 = currentArr[(i + 1) % count];
            if (genders[pIdx1] === genders[pIdx2]) score += 5; 
        }
    }
    return score;
  };

  // --- Handlers ---
  const toggleGender = (idx) => {
    const updated = [...genders];
    updated[idx] = updated[idx] === 'M' ? 'F' : 'M';
    setGenders(updated);
  };

  const toggleConflict = (r, c) => {
    if (r === c) return;
    const newM = [...matrix];
    newM[r] = [...newM[r]];
    newM[c] = [...newM[c]];
    const newVal = !newM[r][c];
    newM[r][c] = newVal;
    newM[c][r] = newVal;
    setMatrix(newM);
  };

  const handleRemoveGuest = (indexToRemove) => {
    if (numPeople <= 3) {
        alert("Minimum 3 guests required.");
        return;
    }
    const newNames = names.filter((_, i) => i !== indexToRemove);
    const newGenders = genders.filter((_, i) => i !== indexToRemove);
    const newMatrix = matrix
        .filter((_, r) => r !== indexToRemove)
        .map(row => row.filter((_, c) => c !== indexToRemove));
    const newArrangement = arrangement
        .filter(personIdx => personIdx !== indexToRemove)
        .map(personIdx => (personIdx > indexToRemove ? personIdx - 1 : personIdx));

    setNames(newNames);
    setGenders(newGenders);
    setMatrix(newMatrix);
    setArrangement(newArrangement);
    setNumPeople(newNames.length); 
  };

  const shuffleArrangement = () => {
    const shuffled = [...arrangement].sort(() => Math.random() - 0.5);
    setArrangement(shuffled);
  };

  const handleOptimize = async () => {
    setIsOptimizing(true);
    setTimeout(() => {
        let bestArr = [...arrangement];
        let bestScore = calculateScore(bestArr);
        let currentArr = [...bestArr];
        const iterations = 5000; 

        for (let i = 0; i < iterations; i++) {
            const idx1 = Math.floor(Math.random() * currentArr.length);
            const idx2 = Math.floor(Math.random() * currentArr.length);
            if (idx1 === idx2) continue;

            const temp = currentArr[idx1];
            currentArr[idx1] = currentArr[idx2];
            currentArr[idx2] = temp;

            const newScore = calculateScore(currentArr);

            if (newScore < bestScore) {
                bestScore = newScore;
                bestArr = [...currentArr];
            } else if (newScore > bestScore && Math.random() > 0.5) {
                // Revert bad move
                 const tempRevert = currentArr[idx1];
                 currentArr[idx1] = currentArr[idx2];
                 currentArr[idx2] = tempRevert;
            } else {
                 // Neutral - keep to explore
            }
            if (bestScore === 0) break;
        }

        setArrangement(bestArr);
        setIsOptimizing(false);
    }, 50);
  };

  // --- Drag & Drop (Mouse) ---
  const handleDragStart = (e, index) => {
    setDraggedSeatIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };
  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverIndex !== index) setDragOverIndex(index);
  };
  const handleDrop = (e, targetSeatIndex) => {
    e.preventDefault();
    if (draggedSeatIndex === null) return;
    const newArrangement = [...arrangement];
    const [movedPerson] = newArrangement.splice(draggedSeatIndex, 1);
    newArrangement.splice(targetSeatIndex, 0, movedPerson);
    setArrangement(newArrangement);
    setDraggedSeatIndex(null);
    setDragOverIndex(null);
  };

  // --- Drag & Drop (Touch) ---
  const handleTouchStart = (e, index) => {
    // Prevent default to stop scrolling if needed, but sometimes we want scroll.
    // Usually long press triggers drag, but here we just do immediate.
    setDraggedSeatIndex(index);
  };

  const handleTouchMove = (e) => {
    e.preventDefault(); // Stop scrolling while dragging
    const touch = e.touches[0];
    const element = document.elementFromPoint(touch.clientX, touch.clientY);
    
    // Find the closest parent with data-seat-index attribute
    const seatElement = element?.closest('[data-seat-index]');
    if (seatElement) {
        const index = parseInt(seatElement.getAttribute('data-seat-index'));
        if (!isNaN(index) && index !== dragOverIndex) {
            setDragOverIndex(index);
        }
    }
  };

  const handleTouchEnd = (e) => {
    if (draggedSeatIndex !== null && dragOverIndex !== null) {
        const newArrangement = [...arrangement];
        const [movedPerson] = newArrangement.splice(draggedSeatIndex, 1);
        newArrangement.splice(dragOverIndex, 0, movedPerson);
        setArrangement(newArrangement);
    }
    setDraggedSeatIndex(null);
    setDragOverIndex(null);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
        parseCSV(evt.target.result);
        setHasStarted(true);
    };
    reader.readAsText(file);
  };

  const parseCSV = (text) => {
    try {
      const lines = text.trim().split(/\r\n|\n/);
      if (lines.length < 2) return;
      const headerRow = lines[0].split(',');
      let nameStartIndex = 2;
      const newNames = headerRow.slice(nameStartIndex).map(h => h.trim()).filter(h => h);
      const newN = newNames.length;
      const newGenders = Array(newN).fill('M');
      const newMatrix = Array.from({ length: newN }, () => Array(newN).fill(false));

      let personCount = 0;
      for (let i = 1; i < lines.length; i++) {
        if (personCount >= newN) break;
        const cells = lines[i].split(',').map(c => c.trim());
        const genderStr = cells[0].toLowerCase();
        const rowGender = (genderStr === 'girl' || genderStr === 'female') ? 'F' : 'M';
        const rowIdx = i - 1; 
        
        if (rowIdx < newN) {
             newGenders[rowIdx] = rowGender;
             for (let j = 0; j < newN; j++) {
                 const cellVal = cells[nameStartIndex + j];
                 if (cellVal && (cellVal.toLowerCase() === 'x' || cellVal === '1')) {
                     newMatrix[rowIdx][j] = true;
                     newMatrix[j][rowIdx] = true;
                 }
             }
             personCount++;
        }
      }
      setNumPeople(newN);
      setNames(newNames);
      setGenders(newGenders);
      setMatrix(newMatrix);
      setArrangement(Array.from({ length: newN }, (_, k) => k)); 
    } catch (err) {
      alert("Error parsing CSV.");
    }
  };

  const getSeatStyle = (index, total) => {
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
    // Radius needs to be adaptive for mobile so it fits in the box
    // Using percentage is safe.
    const radius = 40; 
    const left = 50 + radius * Math.cos(angle);
    const top = 50 + radius * Math.sin(angle);
    return { left: `${left}%`, top: `${top}%` };
  };

  if (!hasStarted) {
    return (
        <div className="flex flex-col h-screen bg-slate-50 font-sans items-center justify-center p-6">
            <div className="max-w-4xl w-full text-center space-y-8 animate-in fade-in zoom-in duration-500">
                <div className="space-y-2">
                    <div className="inline-flex items-center justify-center p-4 bg-indigo-600 rounded-2xl shadow-xl mb-4">
                        <Users className="w-12 h-12 text-white" />
                    </div>
                    <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">Round Table Optimizer</h1>
                    <p className="text-lg text-slate-600 max-w-xl mx-auto">
                        Arranges seating to minimize conflicts and optimize neighbor relationships.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 max-w-2xl mx-auto mt-8 w-full">
                    <button 
                        onClick={handleStartDemo}
                        className="flex flex-col items-center p-6 md:p-8 bg-white border-2 border-slate-100 hover:border-indigo-500 rounded-2xl shadow-sm hover:shadow-xl transition-all group text-left"
                    >
                        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <FileText className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg md:text-xl font-bold text-slate-800 mb-2">Load Demo Data</h3>
                        <p className="text-sm text-slate-500 text-center">
                            Start with a pre-filled class list (24 guests) including genders and conflicts. <br/>
                            <span className="font-medium text-indigo-600">(糟糕的4班关系)</span>
                        </p>
                    </button>

                    <div className="flex flex-col items-center p-6 md:p-8 bg-white border-2 border-slate-100 rounded-2xl shadow-sm hover:shadow-lg transition-all">
                        <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                            <PlayCircle className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg md:text-xl font-bold text-slate-800 mb-2">Start from Scratch</h3>
                        <p className="text-sm text-slate-500 text-center mb-6">
                            Create a new empty table.
                        </p>
                        <div className="flex items-center gap-2 w-full max-w-[200px]">
                            <input 
                                type="number" 
                                min="3" 
                                max="50"
                                value={startScratchCount}
                                onChange={(e) => setStartScratchCount(e.target.value)}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-center font-bold text-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                            />
                        </div>
                        <button 
                            onClick={handleStartFresh}
                            className="mt-4 w-full py-2 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700 transition"
                        >
                            Start
                        </button>
                    </div>
                </div>

                <div className="pt-8 text-slate-400 text-sm">
                    Or <label className="text-indigo-600 font-semibold hover:underline cursor-pointer">
                        upload CSV
                        <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
                    </label>
                </div>
            </div>
        </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans overflow-hidden animate-in fade-in duration-500">
      {/* Matrix Modal */}
      {showMatrixModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                            <Settings2 className="w-5 h-5 text-indigo-600"/>
                            Conflicts
                        </h2>
                    </div>
                    <button onClick={() => setShowMatrixModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition text-slate-500">
                        <X className="w-6 h-6" />
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-2 md:p-6 bg-slate-50">
                    <div className="inline-block min-w-max">
                        <div className="flex">
                            <div className="w-32 shrink-0"></div> 
                            {names.map((n, i) => (
                                <div key={i} className="w-8 flex flex-col justify-end items-center pb-2">
                                    <span className="text-[10px] font-medium text-slate-600 -rotate-45 whitespace-nowrap origin-bottom-left translate-x-3 w-20 overflow-visible">{n}</span>
                                </div>
                            ))}
                        </div>
                        {matrix.map((row, r) => (
                            <div key={r} className="flex items-center h-8 hover:bg-slate-100/50">
                                <div className="w-32 shrink-0 flex items-center justify-end pr-3 gap-2">
                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${genders[r] === 'M' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}`}>
                                        {genders[r] === 'M' ? 'B' : 'G'}
                                    </span>
                                    <span className="text-xs font-medium text-slate-700 truncate text-right" title={names[r]}>{names[r]}</span>
                                </div>
                                {row.map((isConflict, c) => (
                                    <button
                                        key={`${r}-${c}`}
                                        disabled={r === c}
                                        onClick={() => toggleConflict(r, c)}
                                        className={`w-8 h-8 border border-white flex items-center justify-center transition-all ${r === c ? 'bg-slate-200' : ''} ${isConflict ? 'bg-rose-500' : 'bg-white'}`}
                                    >
                                        {isConflict && <X className="w-4 h-4 text-white" />}
                                    </button>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
                <div className="px-6 py-4 border-t border-slate-200 flex justify-end">
                    <button onClick={() => setShowMatrixModal(false)} className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 transition">Done</button>
                </div>
            </div>
        </div>
      )}

      {/* Main Header */}
      <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-3 md:py-4 flex items-center justify-between shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-2 md:gap-3">
            <button onClick={() => setHasStarted(false)} className="p-2 hover:bg-slate-100 rounded-lg transition" title="Back to Start">
                 <Users className="w-5 h-5 text-indigo-600" />
            </button>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-800 leading-tight">Table Optimizer</h1>
            <p className="text-xs text-slate-500 md:hidden">{numPeople} Guests</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 md:gap-4">
          <div className="hidden md:flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
             <UserPlus className="w-4 h-4 text-slate-400" />
             <span className="text-sm font-medium text-slate-600">Guests:</span>
             <input 
                type="number" min="3" max="50" value={numPeople}
                onChange={(e) => setNumPeople(parseInt(e.target.value) || 3)}
                className="w-12 bg-transparent text-center font-bold text-slate-800 outline-none focus:text-indigo-600"
             />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600 bg-slate-100 px-3 py-1.5 rounded-md cursor-pointer hover:bg-slate-200 transition">
            <Upload className="w-4 h-4" />
            <span className="hidden md:inline">Import CSV</span>
            <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden relative">
        
        {/* Left Panel (List) - Hidden on mobile if tab is 'table' */}
        <div className={`
            w-full md:w-1/3 min-w-[350px] max-w-[500px] border-r border-slate-200 bg-white flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10
            ${activeTab === 'table' ? 'hidden md:flex' : 'flex'}
        `}>
          <div className="p-4 md:p-6 border-b border-slate-100 space-y-4">
            <button onClick={() => setShowMatrixModal(true)} className="w-full flex items-center justify-center gap-2 bg-slate-800 text-white py-3 rounded-lg hover:bg-slate-900 transition shadow-lg shadow-slate-200">
              <Maximize2 className="w-4 h-4" />
              Edit Conflicts
            </button>
            <div className="flex items-center gap-3 p-3 bg-indigo-50 rounded-lg border border-indigo-100 cursor-pointer" onClick={() => setEnforceGenderBalance(!enforceGenderBalance)}>
                 <button className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${enforceGenderBalance ? 'bg-indigo-600' : 'bg-slate-300'}`}>
                   <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition ${enforceGenderBalance ? 'translate-x-5' : 'translate-x-1'}`}/>
                 </button>
                 <span className="text-xs font-semibold text-indigo-900 select-none">Separate same-gender</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 md:p-6">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-semibold text-slate-700">Guest List</h3>
                <span className="text-xs text-slate-400">Drag to reorder</span>
            </div>
            
            <div className="space-y-2 pb-20 md:pb-0">
                {visualArrangement.map((personIdx, seatIdx) => {
                    const isViolating = violatingSeats.has(seatIdx);
                    const gender = genders[personIdx];
                    const isBeingDragged = draggedSeatIndex !== null && arrangement[draggedSeatIndex] === personIdx;
                    
                    return (
                        <div 
                            key={`list-${personIdx}`}
                            draggable
                            onDragStart={(e) => handleDragStart(e, seatIdx)} 
                            onDragOver={(e) => handleDragOver(e, seatIdx)}
                            onDrop={(e) => handleDrop(e, seatIdx)}
                            // Touch Handlers for Mobile List
                            onTouchStart={(e) => handleTouchStart(e, seatIdx)}
                            onTouchMove={handleTouchMove}
                            onTouchEnd={handleTouchEnd}
                            data-seat-index={seatIdx}
                            className={`
                                group flex items-center gap-3 p-3 rounded-lg border transition-all pr-2
                                ${isBeingDragged ? 'bg-indigo-50 border-indigo-300 shadow-md scale-105' : 
                                  isViolating ? 'bg-rose-50 border-rose-200' : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm'}
                            `}
                        >
                            <div className="text-slate-300 group-hover:text-slate-400 cursor-grab active:cursor-grabbing">
                                <GripVertical className="w-4 h-4" />
                            </div>
                            <div className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-xs font-bold border ${gender === 'M' ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-pink-100 text-pink-700 border-pink-200'}`}>
                                {seatIdx + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className={`text-sm font-medium truncate ${isViolating ? 'text-rose-700' : 'text-slate-700'}`}>{names[personIdx]}</span>
                                    <button onClick={() => toggleGender(personIdx)} className={`text-[10px] px-1.5 py-0.5 rounded border transition-colors ${gender === 'M' ? 'bg-blue-50 border-blue-100 text-blue-600' : 'bg-pink-50 border-pink-100 text-pink-600'}`}>
                                        {gender === 'M' ? 'Boy' : 'Girl'}
                                    </button>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {isViolating && <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                                <button onClick={() => handleRemoveGuest(personIdx)} className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded transition opacity-0 group-hover:opacity-100 md:opacity-0 md:group-hover:opacity-100 opacity-100">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
          </div>
          
          <div className="hidden md:flex p-4 border-t border-slate-200 bg-slate-50 gap-2">
            <button onClick={shuffleArrangement} className="flex-1 flex justify-center items-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 py-3 rounded-lg font-medium transition shadow-sm active:transform active:scale-95">
                <Shuffle className="w-4 h-4" /> Shuffle
            </button>
            <button onClick={handleOptimize} disabled={isOptimizing} className="flex-[2] flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-lg font-medium transition shadow-sm active:transform active:scale-95 disabled:opacity-70 disabled:cursor-wait">
                {isOptimizing ? <span className="animate-pulse">Optimizing...</span> : <><Sparkles className="w-4 h-4" /> Auto-Optimize</>}
            </button>
          </div>
        </div>

        {/* Right Panel (Visualization) - Hidden on mobile if tab is 'list' */}
        <div className={`
            flex-1 bg-slate-50/50 relative overflow-hidden flex flex-col items-center justify-center p-4 md:p-8
            ${activeTab === 'list' ? 'hidden md:flex' : 'flex'}
        `}>
            {/* Legend - Responsive positioning */}
            <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none z-10">
                <div className="bg-white/90 backdrop-blur px-3 py-2 md:px-4 md:py-3 rounded-xl shadow-sm border border-slate-200 pointer-events-auto">
                    <h2 className="text-xs md:text-sm font-bold text-slate-800 mb-1">Legend</h2>
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 text-[10px] md:text-xs text-slate-600">
                            <span className="w-2.5 h-2.5 bg-rose-500 rounded-full"></span>
                            <span>Violation</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] md:text-xs text-slate-600">
                            <span className="w-2.5 h-2.5 bg-blue-500 rounded-full"></span>
                            <span>Boy</span>
                            <span className="w-2.5 h-2.5 bg-pink-500 rounded-full ml-1"></span>
                            <span>Girl</span>
                        </div>
                    </div>
                </div>

                {violatingSeats.size === 0 ? (
                    <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 px-3 py-2 rounded-lg flex items-center gap-2 shadow-sm animate-in zoom-in duration-300">
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="text-xs md:text-sm font-medium">Perfect!</span>
                    </div>
                ) : (
                    <div className="bg-rose-50 border border-rose-100 text-rose-700 px-3 py-2 rounded-lg flex items-center gap-2 shadow-sm animate-in zoom-in duration-300">
                        <AlertCircle className="w-4 h-4" />
                        <span className="text-xs md:text-sm font-medium">{violatingSeats.size} Issues</span>
                    </div>
                )}
            </div>

            {/* The Table */}
            <div className="relative w-full max-w-[400px] md:max-w-[600px] aspect-square flex items-center justify-center mt-8 md:mt-0">
                <div className="absolute inset-[10%] rounded-full bg-white border-4 border-slate-200 shadow-xl flex items-center justify-center">
                   <div className="text-center opacity-20 select-none">
                      <div className="text-4xl md:text-6xl font-black text-slate-900 tracking-tighter">TABLE</div>
                   </div>
                </div>

                {/* Seats */}
                <div className="absolute inset-0">
                    {visualArrangement.map((personIdx, seatIdx) => {
                        const style = getSeatStyle(seatIdx, numPeople);
                        const isViolating = violatingSeats.has(seatIdx);
                        const isOriginalDragSource = draggedSeatIndex !== null && arrangement[draggedSeatIndex] === personIdx;
                        const gender = genders[personIdx];
                        const baseColor = gender === 'M' ? 'bg-blue-50' : 'bg-pink-50';
                        const borderColor = gender === 'M' ? 'border-blue-500' : 'border-pink-500';
                        const textColor = gender === 'M' ? 'text-blue-900' : 'text-pink-900';
                        const badgeColor = gender === 'M' ? 'bg-blue-600' : 'bg-pink-600';

                        return (
                            <div
                                key={`seat-${personIdx}`}
                                draggable
                                onDragStart={(e) => handleDragStart(e, seatIdx)}
                                onDragOver={(e) => handleDragOver(e, seatIdx)}
                                onDrop={(e) => handleDrop(e, seatIdx)}
                                onTouchStart={(e) => handleTouchStart(e, seatIdx)}
                                onTouchMove={handleTouchMove}
                                onTouchEnd={handleTouchEnd}
                                data-seat-index={seatIdx}
                                className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-move
                                    ${isOriginalDragSource ? 'z-50' : 'z-20'}
                                    transition-all duration-300 ease-out
                                `}
                                style={{
                                    ...style,
                                    transform: `translate(-50%, -50%) scale(${isOriginalDragSource ? 1.25 : 1})`,
                                    opacity: isOriginalDragSource ? 0.9 : 1
                                }}
                            >
                                <div className={`
                                    relative flex flex-col items-center justify-center
                                    w-14 h-14 md:w-20 md:h-20 rounded-full shadow-lg border-2
                                    transition-colors duration-300
                                    ${isViolating ? 'bg-rose-50 border-rose-500 shadow-rose-200' : `${baseColor} ${borderColor} hover:bg-white`}
                                    ${isOriginalDragSource ? 'shadow-xl ring-4 ring-indigo-200/50' : ''}
                                `}>
                                    <div className={`absolute -top-1 -right-1 w-5 h-5 md:w-6 md:h-6 rounded-full flex items-center justify-center text-[10px] md:text-xs font-bold border border-white/50 ${isViolating ? 'bg-rose-500 text-white' : `${badgeColor} text-white`}`}>
                                        {seatIdx + 1}
                                    </div>
                                    <span className={`text-[9px] md:text-[10px] font-bold text-center px-1 leading-tight break-words w-full overflow-hidden ${isViolating ? 'text-rose-800' : textColor}`}>
                                        {names[personIdx]}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Mobile Action Buttons (Visible only on Table tab) */}
            <div className="md:hidden flex gap-2 w-full mt-auto pt-4 pb-20">
                <button onClick={shuffleArrangement} className="flex-1 flex justify-center items-center gap-2 bg-white border border-slate-300 text-slate-700 py-3 rounded-lg font-medium shadow-sm active:scale-95 transition">
                    <Shuffle className="w-4 h-4" /> Shuffle
                </button>
                <button onClick={handleOptimize} disabled={isOptimizing} className="flex-[2] flex justify-center items-center gap-2 bg-indigo-600 text-white py-3 rounded-lg font-medium shadow-sm active:scale-95 transition disabled:opacity-70">
                    {isOptimizing ? <span className="animate-pulse">Optimizing...</span> : <><Sparkles className="w-4 h-4" /> Optimize</>}
                </button>
            </div>
        </div>

        {/* Mobile Tab Bar */}
        <div className="md:hidden absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around p-2 pb-safe z-30">
            <button 
                onClick={() => setActiveTab('list')}
                className={`flex flex-col items-center p-2 rounded-lg w-full transition ${activeTab === 'list' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400'}`}
            >
                <List className="w-5 h-5 mb-1" />
                <span className="text-[10px] font-medium">Guest List</span>
            </button>
            <button 
                onClick={() => setActiveTab('table')}
                className={`flex flex-col items-center p-2 rounded-lg w-full transition ${activeTab === 'table' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400'}`}
            >
                <LayoutGrid className="w-5 h-5 mb-1" />
                <span className="text-[10px] font-medium">Round Table</span>
            </button>
        </div>

      </main>
    </div>
  );
};

export default RoundTableApp;