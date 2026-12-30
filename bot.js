import { getLegalMoves, isKingInCheck, getPieceAttacks, isSquareAttacked } from "./chessEngine.js"

const pieceValues = {P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000}
const transpositionTable = new Map()

const knightTable = [
    [-50, -40, -30, -30, -30,-30, -40, -50],
    [-40, -20, 0, 0, 0, 0, -20, -50],
    [-30, 0, 10, 15, 15, 10, 0, -30],
    [-30, 5, 15, 20, 20, 15, 5, -30],
    [-30, 0, 15, 20, 20, 15, 0, -30],
    [-20, 5, 10, 15, 15, 10, 5, -30],
    [-40, -20, 0, 5, 5, 0, -20, -40],
    [-50, -40, -30, -30, -30, -30, -40, -50]
]

const bishopTable = [
    [-20, -10, -10, -10, -10, -10, -10, -20],
    [-10, 5, 0, 0, 0, 0, 5, -10],
    [-10, 10, 10, 10, 10, 10, 10, -10],
    [-10, 0, 10, 15, 15, 10, 0, -10],
    [-10, 5, 5, 15, 15, 5, 5, -10],
    [-10, 0, 10, 15, 15, 10, 0, -10],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-20, -10, -10, -10, -10, -10, -10, -20]
]

const pawnTable = [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5, 5, 10, 25, 25, 10, 5, 5],
    [0, 0, 0, 20, 20, 0, 0, 0],
    [5, -5, -10, 0, 0, -10, -5, 5],
    [5, 10, 10, -20, -20, 10, 10, 5],
    [0, 0, 0, 0, 0, 0, 0, 0]
]

const rookTable = [
    [0, 0, 0, 5, 5, 0, 0, 0],
    [5, 10, 10, 10, 10, 10, 10, 5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [0, 0, 0, 10, 10, 5, 0, 0]
]

const queenTable = [
    [-20, -10, -10, -5, -5, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 5, 5, 5, 0, -10],
    [-5, 0, 5, 5, 5, 5, 0, -5],
    [0, 0, 5, 5, 5, 5, 0, -5],
    [-10, 5, 5, 5, 5, 5, 0, -10],
    [-10, 0, 5, 0, 0, 0, 0, -10],
    [-20, -10, -10, -5, -5, -10, -10, -20]
]

function getLeastValuableAttacker(board, targetRow, targetCol, color) {
    let bestAttacker = null
    let bestValue = Infinity
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(!piece || piece[0] !== color) continue
            const attacks = getPieceAttacks(board, row, col)
            if(attacks.some(move => move.row === targetRow && move.col === targetCol)) {
                const testBoard = board.map(row => [...row])
                testBoard[targetRow][targetCol] = piece
                testBoard[row][col] = null
                const kingInCheck = isKingInCheck(testBoard, color)
                if(kingInCheck) continue
                const value = pieceValues[piece[1]]
                if(value < bestValue) {
                    bestValue = value
                    bestAttacker = {row, col, piece}
                }
            }
        }
    }
    return bestAttacker
}

function staticExchangeEvaluation(board, move) {
    const newBoard = board.map(row => [...row])
    const movingPiece = newBoard[move.fromRow][move.fromCol]
    const capturedPiece = move.enPassant ? newBoard[move.fromRow][move.toCol] : newBoard[move.toRow][move.toCol]
    if(!capturedPiece) return 0
    const targetRow = move.toRow
    const targetCol = move.toCol
    const gain = [pieceValues[capturedPiece[1]]]
    let placedPiece = movingPiece
    if(movingPiece[1] === "P" && (targetRow === 0 || targetRow === 7)) {
        placedPiece = movingPiece[0] + "Q"
    }
    newBoard[targetRow][targetCol] = placedPiece
    newBoard[move.fromRow][move.fromCol] = null
    if(move.enPassant) {
        newBoard[move.fromRow][move.toCol] = null
    }
    let side = movingPiece[0] === "w" ? "b" : "w"
    while(true) {
        const attacker = getLeastValuableAttacker(newBoard, targetRow, targetCol, side)
        if(!attacker) break
        const capturedValue = pieceValues[newBoard[targetRow][targetCol][1]]
        let promotionBonus = 0
        if(attacker.piece[1] === "P" && (targetRow === 0 || targetRow === 7)) {
            promotionBonus = pieceValues.Q - pieceValues.P
        }
        gain.push(capturedValue + promotionBonus - gain[gain.length - 1])
        let capturingPiece = attacker.piece
        if(capturingPiece[1] === "P" && (targetRow === 0 || targetRow === 7)) {
            capturingPiece = capturingPiece[0] + "Q"
        }
        newBoard[targetRow][targetCol] = capturingPiece
        newBoard[attacker.row][attacker.col] = null
        side = side === "w" ? "b" : "w"
        if(gain.length >= 30) break
    }
    for(let i = gain.length - 2; i >= 0; i--) {
        gain[i] = -Math.max(-gain[i], gain[i + 1])
    }
    return gain[0]
}

function evaluatePieceSafety(board) {
    let score = 0
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(!piece || piece[1] === "K") continue
            const color = piece[0]
            const enemyColor = color === "w" ? "b" : "w"
            let attackers = []
            let defenders = []
            for(let r = 0; r < 8; r++) {
                for(let c = 0; c < 8; c++) {
                    const otherPiece = board[r][c]
                    if(!otherPiece || (r === row && c === col)) continue
                    const attacks = getPieceAttacks(board, r, c)
                    if(attacks.some(move => move.row === row && move.col === col)) {
                        if(otherPiece[0] === enemyColor) {
                            attackers.push(pieceValues[otherPiece[1]])
                        } else {
                            defenders.push(pieceValues[otherPiece[1]])
                        }
                    }
                }
            }
            if(attackers.length > 0) {
                attackers.sort((a, b) => a - b)
                defenders.sort((a, b) => a - b)
                const cheapestAttacker = attackers[0]
                const cheapestDefender = defenders.length > 0 ? defenders[0] : Infinity
                let penalty = pieceValues[piece[1]] * 0.15
                if(cheapestDefender <= cheapestAttacker) {
                    penalty *= 0.25
                }
                score += color === "w" ? -penalty : penalty
            }
         }
    }
    return score
}

export function evaluateBoard(board) {
    let score = 0
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(piece) {
                const value = pieceValues[piece[1]]
                if(piece[0] === "w") {
                    score += value
                } else {
                    score -= value
                }
                if(piece[1] === "N") {
                    const tableRow = piece[0] === "w" ? row : 7 - row
                    const bonus = knightTable[tableRow][col]
                    score += piece[0] === "w" ? bonus : -bonus
                }
                if(piece[1] === "B") {
                    const tableRow = piece[0] === "w" ? row : 7 - row
                    const bonus = bishopTable[tableRow][col]
                    score += piece[0] === "w" ? bonus : -bonus
                }
                if(piece[1] === "P") {
                    const tableRow = piece[0] === "w" ? 7 - row : row
                    const bonus = pawnTable[tableRow][col]
                    score += piece[0] === "w" ? bonus : -bonus
                }
                if(piece[1] === "R") {
                    const tableRow = piece[0] === "w" ? 7 - row : row
                    const bonus = rookTable[tableRow][col]
                    score += piece[0] === "w" ? bonus : -bonus
                }
                if(piece[1] === "Q") {
                    const tableRow = piece[0] === "w" ? 7 - row : row
                    const bonus = queenTable[tableRow][col]
                    score += piece[0] === "w" ? bonus : -bonus
                }
                if(piece[1] === "N" || piece[1] === "B") {
                const startingRow = piece[0] === "w" ? 7 : 0
                const startingCol = piece[1] === "N" ? [1, 6] : [2, 5]
                if(row !== startingRow || !startingCol.includes(col)) {
                    score += piece[0] === "w" ? 30 : -30
                    }
                }
                const attacks = getPieceAttacks(board, row, col) 
                attacks.forEach(move => {
                    if([3, 4].includes(move.row) && [3, 4].includes(move.col)) {
                        score += piece[0] === "w" ? 10 : -10
                    }
                })
                if([3, 4].includes(row) && [3, 4].includes(col)) {
                    score += piece[0] === "w" ? 20 : -20
                }
                if(piece[1] === "P") {
                    const advancement = piece[0] === "w" ? 6 - row : row - 1
                    const fileMultiplier = [3, 4].includes(col) ? 8 : [2, 5].includes(col) ? 5 : 2
                    score += piece[0] === "w" ? advancement * fileMultiplier : -advancement * fileMultiplier
                }
            }
        }
    }
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(piece === "wK" && row === 7 && (col === 6 || col ===2)) {
                score += 40
            }
            if(piece === "bK" && row === 0 && (col === 6 || col === 2)) {
                score -= 40
            }
        }
    }
    score += evaluatePieceSafety(board)
    score += evaluateKingSafety(board)
    score += evaluateDoubledPawns(board)
    score += evaluateIsolatedPawn(board)
    score += evaluatePassedPawns(board)
    score += evaluateConnectedPawns(board)
    score += evaluateKingAttack(board)
    return score
}

function evaluateKingSafety(board) {
    let score = 0
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(!piece || piece[1] !== "K") continue
            const color = piece[0]
            const enemyColor = color === "w" ? "b" : "w"
            let attackedSquares = 0
            let defendedSquares = 0
            for(let r = row - 1; r <= row + 1; r++) {
                for(let c = col - 1; c <= col + 1; c++) {
                    if( r < 0 || r > 7 || c < 0 || c > 7) continue
                    if(r === row && c === col) continue
                    if(isSquareAttacked(board, r,c, enemyColor)) {
                        attackedSquares++
                    }
                    if(isSquareAttacked(board, r, c, color)) {
                        defendedSquares++
                    }
                }
            } 
            let kingScore = defendedSquares * 8 - attackedSquares * 15
            if(col >= 2 && col <= 5 && row >= 2 && row <= 5) {
                kingScore -= 25
            }
            score += color === "w" ? kingScore : -kingScore
        }
    }
    return score
}

function evaluateDoubledPawns(board) {
    let score = 0
    for(let col = 0; col <8; col++) {
        let whitePawns = 0
        let blackPawns = 0
        for(let row = 0; row< 8; row++) {
            const piece = board[row][col]
            if(piece === "wP") whitePawns++
            if(piece === "bP") blackPawns++
        }
        if(whitePawns > 1) {
            score -= (whitePawns - 1) * 20
        }
        if(blackPawns > 1) {
            score += (blackPawns - 1) * 20
        }
    }
    return score
}

function evaluateIsolatedPawn(board) {
    let score = 0
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(piece !== "wP" && piece !== "bP") continue
            const color = piece[0]
            let hasNeighbor = false
            for(let neighborCol of [col - 1, col + 1]) {
                if(neighborCol < 0 || neighborCol > 7) continue
                for(let r = 0; r < 8; r++) {
                    if(board[r][neighborCol] === color + "P") {
                        hasNeighbor = true
                        break
                    }
                }
            }
            if(!hasNeighbor) {
                score += color === "w" ? -15 : 15
            }
        }
    }
    return score
}

function evaluatePassedPawns(board) {
    let score = 0
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(piece !== "wP" && piece !== "bP") continue
            const color = piece[0]
            const enemyColor = color === "w" ? "b" : "w"
            let isPassed = true
            for(let c = Math.max(0, col - 1); c <= Math.min(7, col + 1); c++) {
                for(let r = 0; r < 8; r++) {
                    const enemyPawn = board[r][c]
                    if(enemyPawn === enemyColor + "P") {
                        if(color === "w" && r < row) isPassed = false
                        if(color === "b" && r > row) isPassed = false
                    }
                }
            }
            if(isPassed) {
                const advancement = color === "w" ? 6 -row : row -1
                const bonus = 15 + advancement * 12
                score += color === "w" ? bonus : -bonus
            }
        }
    }
    return score
}

function evaluateConnectedPawns(board) {
    let score = 0
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(piece !== "wP" && piece !== "bP") continue
            const color = piece[0]
            const direction = color === "w" ? -1 : 1
            let connected = false
            for(const neighborCol of [col - 1, col + 1]) {
                const neighborRow = row + direction
                if(neighborCol < 0 || neighborCol > 7) continue
                if(neighborRow < 0 || neighborRow > 7) continue
                if(board[neighborRow][neighborCol] === color + "P") {
                    connected = true
                    break
                }
            }
            if(connected) {
                score += color == "w" ? 12 : -12
            }
        }
    }
    return score
}

function evaluateKingAttack(board) {
    let score = 0
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(!piece || piece[1] !== "K") continue
            const KingColor = piece[0]
            const attackingColor = KingColor === "w" ? "b" : "w"
            let attackCount = 0
            for(let r = row - 2; r <= row + 2; r++) {
                for(let c = col; c <= col + 2; c++) {
                    if(r < 0 || r > 7 || c < 0 || c > 7) continue
                    if(isSquareAttacked(board, r, c, attackingColor)) {
                        attackCount++
                    }
                }
            }
            const attackBonus = attackCount * 5
            score += attackingColor === "w" ? attackBonus : -attackBonus
        }
    }
    return score
}

export function getAllLegalMoves(board, color, castlingRights, enPassantTarget) {
    const allMoves = []
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(piece && piece[0] === color) {
                const moves = getLegalMoves(board, row, col, castlingRights, enPassantTarget)
                moves.forEach(move => {allMoves.push({fromRow: row, fromCol: col, toRow: move.row, toCol: move.col, enPassant: move.enPassant || false, castle: move.castle || null})})
            }
        }
    }
    return allMoves
}

function orderMoves(board, moves) {
    return moves.sort((a, b) => {
        function getMoveScore(move) {
            const movingPiece = board[move.fromRow][move.fromCol]
            const capturedPiece = move.enPassant ? (movingPiece[0] === "w" ? "bP" : "wP") : board[move.toRow][move.toCol]
            let score = 0
            if(capturedPiece) {
                score += staticExchangeEvaluation(board, move)
            }
            if(movingPiece[1] === "P" && (move.toRow === 0 || move.toRow === 7)) {
                score += 800
            }
            return score
        }
        return getMoveScore(b) - getMoveScore(a)
    })
}

export function simulateMove(board, move, castlingRights) {
    const newBoard = board.map(row => [...row])
    const piece = newBoard[move.fromRow][move.fromCol]
    const capturedPiece = move.enPassant ? newBoard[move.fromRow][move.toCol] : newBoard[move.toRow][move.toCol]
    const newCastlingRights = updateCastlingRights(castlingRights, move, piece, capturedPiece)
    const newEnPassantTarget = getNewEnPassantTarget(move, piece)
    newBoard[move.toRow][move.toCol] = piece
    if(piece[1] === "P" && (move.toRow === 0 || move.toRow === 7)) {
        newBoard[move.toRow][move.toCol] = piece[0] + "Q"
    }
    newBoard[move.fromRow][move.fromCol] = null
    if(move.enPassant) {
        newBoard[move.fromRow][move.toCol] = null
    }
    if(move.castle) {
        const row = move.fromRow
        if(move.toCol > move.fromCol) {
            newBoard[row][5] = newBoard[row][7]
            newBoard[row][7] = null
        } else {
            newBoard[row][3] = newBoard[row][0]
            newBoard[row][0] = null
        }
    }
    return {board: newBoard, castlingRights: newCastlingRights, enPassantTarget: newEnPassantTarget}
}

export function getNewEnPassantTarget(move, piece) {
    if(piece[1] === "P" && Math.abs(move.toRow - move.fromRow) === 2) {
        return {row: (move.fromRow + move.toRow) / 2, col: move.fromCol}
    }
    return null
}

export function copyCastlingRights(castlingRights) {
    return {...castlingRights}
}

export function updateCastlingRights(castlingRights, move, piece, capturedPiece) {
    const newRights = copyCastlingRights(castlingRights)
    if(piece === "wK") {
        newRights.whiteKingSide = false
        newRights.whiteQueenSide = false
    }
    if(piece === "bK") {
        newRights.blackKingSide = false
        newRights.blackQueenSide = false
    }
    if(piece === "wR") {
        if(move.fromRow === 7 && move.fromCol === 0) newRights.whiteQueenSide = false
        if(move.fromRow === 7 && move.fromCol === 7) newRights.whiteKingSide = false
    }
    if(piece === "bR") {
        if(move.fromRow === 0 && move.fromCol === 0) newRights.blackQueenSide = false
        if(move.fromRow === 0 && move.fromCol === 7) newRights.blackKingSide = false
    }
    if(capturedPiece === "wR") {
        if(move.toRow === 7 && move.toCol === 0) newRights.whiteQueenSide = false
        if(move.toRow === 7 && move.toCol === 7) newRights.whiteKingSide = false
    }
    if(capturedPiece === "bR") {
        if(move.toRow === 0 && move.toCol === 0) newRights.blackQueenSide = false
        if(move.toRow === 0 && move.toCol === 7) newRights.blackKingSide = false
    }
    return newRights
}

function quiescenceSearch(board, maximizingPlayer, castlingRights, enPassantTarget, alpha, beta, qDepth = 0) {
    const color = maximizingPlayer ? "w" : "b"
    const inCheck = isKingInCheck(board, color)
    const moves = getAllLegalMoves(board, color, castlingRights, enPassantTarget)
    if(moves.length === 0) {
        if(inCheck) {
            return maximizingPlayer ? -100000 - qDepth : 100000 + qDepth
        }
        return 0
    }
    if(qDepth >= 8) {
        return evaluateBoard(board)
    }
    let standPat = evaluateBoard(board)
    if(!inCheck) {
        if(maximizingPlayer) {
            if(standPat >= beta) return beta
            alpha = Math.max(alpha, standPat)
        } else {
            if(standPat <= alpha) return alpha
            beta = Math.min(beta, standPat) 
        }
    }
    const tacticalMoves = inCheck ? moves : moves.filter(move => {const piece = board[move.fromRow][move.fromCol] 
        return board[move.toRow][move.toCol] !== null || move.enPassant || (piece[1] === "P" && (move.toRow === 0 || move.toRow === 7))
    })
    orderMoves(board, tacticalMoves)
    if(maximizingPlayer) {
        let bestScore = inCheck ? -Infinity : standPat
        for(const move of tacticalMoves) {
            const result = simulateMove(board, move, castlingRights)
            const score = quiescenceSearch(result.board, false, result.castlingRights, result.enPassantTarget, alpha, beta, qDepth + 1)
            bestScore = Math.max(bestScore, score)
            alpha = Math.max(alpha, bestScore)
            if(beta <= alpha) break
        }
        return bestScore
    } else {
        let bestScore = inCheck ? Infinity : standPat
        for(const move of tacticalMoves) {
            const result = simulateMove(board, move, castlingRights)
            const score = quiescenceSearch(result.board, true, result.castlingRights, result.enPassantTarget, alpha, beta, qDepth + 1)
            bestScore = Math.min(bestScore, score)
            beta = Math.min(beta, bestScore)
            if(beta <= alpha) break
        }
        return bestScore
    }
}

function getPositionKey(board, maximizingPlayer, castlingRights, enPassantTarget) {
    const boardKey = board.map(row => row.map(piece => piece || "--").join("")).join("")
    const turnKey = maximizingPlayer ? "w" : "b"
    const castleKey = [castlingRights.whiteKingSide ? "K" : "", castlingRights.whiteQueenSide ? "Q" : "", castlingRights.blackKingSide ? "k" : "", castlingRights.blackQueenSide ? "q" : ""].join("")
    const epKey = enPassantTarget ? `${enPassantTarget.row}, ${enPassantTarget.col}` : "-"
    return `${boardKey}|${turnKey}|${castleKey}|${epKey}`
}

export function minimax(board, depth, maximizingPlayer, castlingRights, enPassantTarget, alpha = -Infinity, beta = Infinity) {
    const positionKey = getPositionKey(board, maximizingPlayer, castlingRights, enPassantTarget)
    const originalAlpha= alpha
    const originalBeta = beta
    const cachedResult = transpositionTable.get(positionKey)
    if(cachedResult && cachedResult.depth >= depth) {
        if(cachedResult.flag === "exact") {
            return cachedResult.score
        }
        if(cachedResult.flag === "lower") {
            alpha = Math.max(alpha, cachedResult.score)
        } else if(cachedResult.flag === "upper") {
            beta = Math.min(beta, cachedResult.score)
        }
        if(alpha >= beta) {
            return cachedResult.score
        }
    }
    const color = maximizingPlayer ? "w" : "b"
    const moves = getAllLegalMoves(board, color, castlingRights, enPassantTarget)
    orderMoves(board, moves)
    if(moves.length === 0) {
        if(isKingInCheck(board, color)) {
            return maximizingPlayer ? -100000 - depth : 100000 + depth
        }
        return 0
    }
    if(depth === 0) {
        return quiescenceSearch(board, maximizingPlayer, castlingRights, enPassantTarget, alpha, beta)
    }
    if(maximizingPlayer) {
        let bestScore = -Infinity
        for(const move of moves) {
            const result = simulateMove(board, move, castlingRights)
            const score = minimax(result.board, depth - 1, false, result.castlingRights, result.enPassantTarget, alpha, beta)
            bestScore = Math.max(bestScore, score)
            alpha = Math.max(alpha, bestScore)
            if(beta <= alpha) {
                break
            }
        }
        let flag = "exact"
        if(bestScore <= originalAlpha) {
            flag = "upper"
        } else if(bestScore >= originalBeta) {
            flag = "lower"
        }
        transpositionTable.set(positionKey, {depth, score: bestScore, flag} )
        return bestScore
    } else {
        let bestScore = Infinity
        for(const move of moves) {
            const result = simulateMove(board, move, castlingRights)
            const score = minimax(result.board, depth - 1, true, result.castlingRights, result.enPassantTarget, alpha, beta)
            bestScore = Math.min(bestScore, score)
            beta = Math.min(beta, bestScore)
            if(beta <= alpha) {
                break
            }
        }
        let flag = "exact"
        if(bestScore <= originalAlpha) {
            flag = "upper"
        } else if(bestScore >= originalBeta) {
            flag = "lower"
        }
        transpositionTable.set(positionKey, {depth, score: bestScore, flag})
        return bestScore
    }
}

export function searchBestMove(board, maxDepth, castlingRights, enPassantTarget) {
    let bestMove = null
    for(let depth = 1; depth <= maxDepth; depth++) {
        let iterationBestMove = null
        let iterationBestScore = Infinity
        let alpha = -Infinity
        let beta = Infinity
        const moves = getAllLegalMoves(board, "b", castlingRights, enPassantTarget)
        orderMoves(board, moves)
        for(const move of moves) {
            const result = simulateMove(board, move, castlingRights)
            const score = minimax(result.board, depth - 1, true, result.castlingRights, result.enPassantTarget, alpha, beta)
            if(score < iterationBestScore) {
                iterationBestScore = score
                iterationBestMove = move
            }
            beta = Math.min(beta, iterationBestScore)
        }
        if(iterationBestMove !== null) {
            bestMove = iterationBestMove
        }
    }
    return bestMove
}

export function getBestMove(board, depth, castlingRights, enPassantTarget) {
    const moves = getAllLegalMoves(board, "b", castlingRights, enPassantTarget)
    let bestMove = null
    let bestScore = Infinity
    for(const move of moves) {
        const result = simulateMove(board, move, castlingRights)
        const score = minimax(result.board, depth - 1, true, result.castlingRights, result.enPassantTarget)
        if(score < bestScore) {
            bestScore = score
            bestMove = move 
        }
    }
    return bestMove
}