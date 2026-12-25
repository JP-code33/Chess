import { createStartingBoard, getPieceMoves, findKing, isSquareAttacked, isKingInCheck, getPieceAttacks, getLegalMoves, hasAnyLegalMoves} from "./chessEngine.js"
import { evaluateBoard, getAllLegalMoves, getNewEnPassantTarget, simulateMove, updateCastlingRights, minimax, getBestMove } from "./bot.js"
let board = createStartingBoard()
let selectedSquare = null
let possibleMoves = []
let currentTurn = "w"
let gameOver = false
let castlingRights = {whiteKingSide: true, whiteQueenSide: true, blackKingSide: true, blackQueenSide: true}
const whitePlayer = document.getElementById("whitePlayer")
const blackPlayer = document.getElementById("blackPlayer")
const chessboard = document.getElementById("chessboard")
const gameMessage = document.getElementById("gameMessage")
let moveHistory = []
const previousMoveButton = document.getElementById("previousMoveButton")
previousMoveButton.addEventListener("click", undoMove)
let redoHistory = []
const nextMoveButton = document.getElementById("nextMoveButton")
nextMoveButton.addEventListener("click", redoMove)
let enPassantTarget = null
let promotionPending = false
let promotionSquare = null
let positionHistory = []
let halfMoveClock = 0

//const testBoard = Array.from({length: 8}, () => Array(8).fill(null)) 

function createBoard() {
    chessboard.innerHTML = ""
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const square = document.createElement("div")
            square.classList.add("square")
            if((row + col) % 2 === 0) {
                square.classList.add("lightSquare")
            } else {
                square.classList.add("darkSquare")
            }
            const piece = board[row][col]
            if(piece === currentTurn + "K" && isKingInCheck(board, currentTurn)) {
                square.classList.add("kingInCheck")
            }
            if(piece) {
                const symbol = getPieceSymbol(piece)
                const pieceElement = document.createElement("span")
                pieceElement.textContent = symbol
                pieceElement.classList.add("piece")
                if("♙♖♘♗♕♔".includes(symbol)) {
                    pieceElement.classList.add("whitePiece")
                } else {
                    pieceElement.classList.add("blackPiece")
                }
                square.appendChild(pieceElement)
            }
            square.dataset.row = row
            square.dataset.col = col
            chessboard.appendChild(square)
         }
    }
    if(positionHistory.length === 0) {
        positionHistory.push(getPositionKey())
        console.log("Position recorded:", positionHistory.length)
    }
    checkGameOver()
}

function getPositionKey() {
    return JSON.stringify({board, currentTurn, castlingRights, enPassantTarget})
}

function checkThreefoldRepetition() {
    const currentPosition = getPositionKey()
    const repetittions = positionHistory.filter(position => position === currentPosition).length
    console.log("current position count", repetittions)
    console.log("positions recorded", positionHistory.length)
    if(repetittions >= 3) {
        gameOver = true
        gameMessage.textContent = "Draw by repetition"
        return true
    }
    return false
}

function getPieceSymbol(piece) {
    const pieces = {
        wK: "♔",
        wQ: "♕",
        wR: "♖",
        wB: "♗",
        wN: "♘",
        wP: "♙",
        bK: "♚",
        bQ: "♛",
        bR: "♜",
        bB: "♝",
        bN: "♞",
        bP: "♟",
    }
    return pieces[piece]
}

function checkInsufficientMaterial() {
    const pieces = []
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(piece && piece[1] !== "K") {
                pieces.push({piece: piece, row: row, col: col})
            }
        }
    }
    if(pieces.length === 0) {
        return true
    }
    if(pieces.length === 1) {
        return pieces[0].piece[1] === "B" || pieces[0].piece[1] === "N"
    }
    if(pieces.every(item => item.piece[1] === "B")) {
        const firstColor = (pieces[0].row + pieces[0].col) % 2
        return pieces.every(item => {
            return(item.row + item.col) % 2 === firstColor
        })
    }
    return false
}

function updateTurnDisplay() {
    whitePlayer.classList.toggle("activePlayer", currentTurn === "w")
    blackPlayer.classList.toggle("activePlayer", currentTurn === "b")
}

function checkGameOver() {
    gameOver = false
    if(checkInsufficientMaterial()) {
        gameOver = true
        gameMessage.textContent = "Draw by insufficient material"
        return
    } 
    const hasMoves = hasAnyLegalMoves(board, currentTurn, castlingRights, enPassantTarget)
    const inCheck = isKingInCheck(board, currentTurn)
    if(!hasMoves && inCheck) {
        gameOver = true
        gameMessage.textContent = currentTurn === "w" ? "Checkmate! Black wins" : "Checkmate! White wins"
        return
    }
    if(checkSeventyFiveMoveRule()) {
        return
    } else if(!hasMoves && !inCheck) {
        gameOver = true
        gameMessage.textContent = "Draw by Stalemate"
    } else if(inCheck) {
        gameMessage.textContent = "Check"
    } else {
        gameMessage.textContent = ""
    }
}

createBoard()
updateTurnDisplay()

function updateMoveHistory() {
    const historyElement = document.getElementById("moveHistory")
    if(moveHistory.length === 0) {
        historyElement.textContent = "No moves yet"
        return
    }
    historyElement.innerHTML = ""
    for(let i = 0; i < moveHistory.length; i += 2) {
        const moveRow = document.createElement("div")
        moveRow.classList.add("moveRow")
        const moveNumber = document.createElement("span")
        moveNumber.textContent = `${Math.floor(i / 2) + 1}.`
        const whiteMove = document.createElement("span")
        whiteMove.textContent = moveHistory[i].notation
        moveRow.appendChild(moveNumber)
        moveRow.appendChild(whiteMove)
        if(moveHistory[i + 1]) {
            const blackMove = document.createElement("span") 
            blackMove.textContent = moveHistory[i + 1].notation
            moveRow.appendChild(blackMove)
        }
        historyElement.appendChild(moveRow)
    }
}

function undoMove() {
    if(moveHistory.length === 0) {
        return
    }
    const lastMove = moveHistory.pop()
    halfMoveClock = lastMove.halfmoveClockBefore
    console.log("undo restore", halfMoveClock)
    positionHistory.pop()
    enPassantTarget = lastMove.enPassantTargetBefore ? {...lastMove.enPassantTargetBefore} : null
    castlingRights = {...lastMove.castlingRightsBefore}
    redoHistory.push(lastMove)
    board[lastMove.fromRow][lastMove.fromCol] = lastMove.piece
    board[lastMove.toRow][lastMove.toCol] = lastMove.capturedPiece
    if(lastMove.enPassant) {
        board[lastMove.fromRow][lastMove.toCol] = lastMove.capturedPiece
        board[lastMove.toRow][lastMove.toCol] = null
    }
    if(lastMove.castle === "kingSide") {
        board[lastMove.fromRow][7] = board[lastMove.fromRow][5]
        board[lastMove.fromRow][5] = null
    }
    if(lastMove.castle === "queenSide") {
        board[lastMove.fromRow][0] = board[lastMove.fromRow][3]
        board[lastMove.fromRow][3] = null
    }
    currentTurn = currentTurn === "w" ? "b" : "w"
    selectedSquare = null
    possibleMoves = []
    createBoard()
    updateTurnDisplay()
    updateMoveHistory()
    checkGameOver()
}

function redoMove() {
    if(redoHistory.length === 0) {
        return
    }

    const lastMove = redoHistory.pop()
    halfMoveClock = lastMove.halfMoveClockAfter
    console.log("redo stored", halfMoveClock)
    console.log("saved b4", lastMove.halfmoveClockBefore)
    console.log("saved after", lastMove.halfMoveClockAfter)
    enPassantTarget = lastMove.enPassantTargetAfter ? {...lastMove.enPassantTargetAfter} : null
    castlingRights = {...lastMove.castlingRightsAfter}
    board[lastMove.toRow][lastMove.toCol] = lastMove.promoted ? lastMove.piece[0] + (lastMove.promotionChoice || "Q") : lastMove.piece
    board[lastMove.fromRow][lastMove.fromCol] = null
    if(lastMove.enPassant) {
        board[lastMove.fromRow][lastMove.toCol] = null
    }
    if(lastMove.castle === "kingSide") {
        board[lastMove.fromRow][5] = board[lastMove.fromRow][7]
        board[lastMove.fromRow][7] = null
    }
    if(lastMove.castle === "queenSide") {
        board[lastMove.fromRow][3] = board[lastMove.fromRow][0]
        board[lastMove.fromRow][0] = null
    }
    moveHistory.push(lastMove)
    currentTurn = currentTurn === "w" ? "b" : "w"
    positionHistory.push(getPositionKey()) 
    if(checkThreefoldRepetition()) {
        createBoard()
        return
    }
    if(checkFiftyMoveRule()) {
        createBoard()
        return
    }
    if(checkSeventyFiveMoveRule()) {
        createBoard()
        return
    } 
    selectedSquare = null
    possibleMoves = []
    createBoard()
    updateTurnDisplay()
    updateMoveHistory()
    checkGameOver()
}

chessboard.addEventListener("click", function(event) {
    if(gameOver || promotionPending || currentTurn === "b") return
    const square = event.target.closest(".square")
    if(!square) {
        return
    }
    const row = Number(square.dataset.row)
    const col = Number(square.dataset.col)
    const piece = board[row][col]
    if(piece && piece[0] === currentTurn) {
        document.querySelectorAll(".square").forEach(square => {
            square.classList.remove("selectedSquare", "possibleMove", "possibleCapture")
        })
        selectedSquare = {row, col}
        possibleMoves = getLegalMoves(board, row, col, castlingRights, enPassantTarget)
        
        document.querySelectorAll(".square").forEach(square => {
            square.classList.remove("possibleMove", "possibleCapture")
        })
        
        possibleMoves.forEach(move => {
            const targetSquare = document.querySelector(`[data-row="${move.row}"][data-col="${move.col}"]`)
            if(board[move.row][move.col]) {
                targetSquare.classList.add("possibleCapture")
            } else {
                targetSquare.classList.add("possibleMove")
            }
        })

        document.querySelectorAll(".square").forEach(square => {
            square.classList.remove("selectedSquare")
        })
        
        square.classList.add("selectedSquare")
    } else if(selectedSquare) {
        const selectedMove = possibleMoves.find(move => {
            return move.row === row && move.col === col
        })
        if(selectedMove) {
            applyMove(selectedMove, selectedSquare.row, selectedSquare.col)
            const from = getSquareName(selectedSquare.row, selectedSquare.col)
            const to = getSquareName(row, col)
            redoHistory = []
            const movingPiece = board[selectedSquare.row][selectedSquare.col]
            const capturedPiece = selectedMove.enPassant ? board[selectedSquare.row][col] : board[row][col]
            const notation = getMoveNotation(movingPiece, selectedSquare.row, selectedSquare.col, row, col, capturedPiece)
            const halfmoveClockBefore = halfMoveClock
            if(movingPiece[1] === "P" || capturedPiece) {
                halfMoveClock = 0
            } else {
                halfMoveClock++
            }
            moveHistory.push({from: from, to: to, piece: movingPiece, fromRow: selectedSquare.row, fromCol: selectedSquare.col, toRow: row, toCol: col, capturedPiece: capturedPiece, promoted: movingPiece[1] === "P" && (row === 0 || row === 7), castlingRightsBefore: {...castlingRights}, castle: selectedMove.castle, enPassantTargetBefore: enPassantTarget ? {...enPassantTarget} : null, enPassant: selectedMove.enPassant, castlingRightsAfter: {...castlingRights}, enPassantTargetAfter: enPassantTarget ? {...enPassantTarget} : null, halfmoveClockBefore: halfmoveClockBefore, halfMoveClockAfter: halfMoveClock, notation: notation})
            updateMoveHistory()
            enPassantTarget = null
            if(movingPiece[1] === "P" && Math.abs(row - selectedSquare.row) === 2) {
                enPassantTarget = {row: (row + selectedSquare.row) / 2, col: col}
            }
            board[row][col] = board[selectedSquare.row][selectedSquare.col]
            if(selectedMove.enPassant) {
                board[selectedSquare.row][col] = null
            }
            if(selectedMove.castle === "kingSide") {
                board[row][5] = board[row][7]
                board[row][7] = null
            }
            if(selectedMove.castle === "queenSide") {
                board[row][3] = board[row][0]
                board[row][0] = null
            }
            board[selectedSquare.row][selectedSquare.col] = null
            if(movingPiece[1] === "P" && (row === 0 || row === 7)) {
                showPromotionMenu(movingPiece[0], row, col)
                return
            }
            if(movingPiece === "wR" && selectedSquare.row === 7 && selectedSquare.col === 7) {
                castlingRights.whiteKingSide = false
            }
            if(movingPiece === "wR" && selectedSquare.row === 7 && selectedSquare.col === 0) {
                castlingRights.whiteQueenSide = false
            }
            if(movingPiece === "bR" && selectedSquare.row === 0 && selectedSquare.col === 7) {
                castlingRights.blackKingSide = false
            }
            if(movingPiece === "bR" && selectedSquare.row === 0 && selectedSquare.col === 0) {
                castlingRights.blackQueenSide = false
            }
            if(movingPiece === "wK") {
                castlingRights.whiteKingSide = false
                castlingRights.whiteQueenSide = false
            }
            if(movingPiece === "bK") {
                castlingRights.blackKingSide = false
                castlingRights.blackQueenSide = false
            }
            if(capturedPiece === "wR" && row === 7 && col === 7) {
                castlingRights.whiteKingSide = false
            }
            if(capturedPiece === "wR" && row === 7 && col === 0) {
                castlingRights.whiteQueenSide = false
            }
            if(capturedPiece === "bR" && row === 0 && col === 7) {
                castlingRights.blackKingSide = false
            }
            if(capturedPiece === "bR" && row === 0 && col === 0) {
                castlingRights.blackQueenSide = false
            }
            moveHistory[moveHistory.length - 1].castlingRightsAfter = {...castlingRights}
            moveHistory[moveHistory.length - 1].enPassantTargetAfter = enPassantTarget ? {...enPassantTarget} : null
            currentTurn = currentTurn === "w" ? "b" : "w"
            const opponentInCheck = isKingInCheck(board, currentTurn)
            const opponentHasMoves = hasAnyLegalMoves(board, currentTurn, castlingRights, enPassantTarget)
            if(opponentInCheck && !opponentHasMoves) {
                moveHistory[moveHistory.length - 1].notation += "#"
            } else if(opponentInCheck) {
                moveHistory[moveHistory.length - 1].notation += "+"
            }
            updateMoveHistory()
            positionHistory.push(getPositionKey())
            console.log("postion recorded", positionHistory.length)
            if(checkThreefoldRepetition()) {
                createBoard()
                return
            }
            if(checkFiftyMoveRule()) {
                createBoard()
                return
            }
            if(checkSeventyFiveMoveRule()) {
                createBoard()
                return
            }
            updateTurnDisplay()
            selectedSquare = null
            possibleMoves = []
            createBoard()
            checkGameOver()
            if(isKingInCheck(board, currentTurn)) {
            }
        }
    }
})

function applyMove(selectedMove, fromRow, fromCol, isBot = false) {
    const row  = selectedMove.row
    const col = selectedMove.col
    const from = getSquareName(fromRow, fromCol)
    const to = getSquareName(row, col)
    redoHistory = []
    const movingPiece = board[fromRow][fromCol]
    const capturedPiece = selectedMove.enPassant ? board[fromRow][col] : board[row][col]
    const notation = getMoveNotation(movingPiece, fromRow, fromCol, row, col, capturedPiece)
    const halfmoveClockBefore = halfMoveClock
    if(movingPiece[1] === "P" || capturedPiece) {
        halfMoveClock = 0
    } else {
        halfMoveClock++
    }
    moveHistory.push({from: from, to: to, piece: movingPiece, fromRow: fromRow, fromCol: fromCol, toRow: row, toCol: col, capturedPiece: capturedPiece, promoted: movingPiece[1] === "P" && (row === 0 || row === 7), castlingRightsBefore: {...castlingRights}, castle: selectedMove.castle, enPassantTargetBefore: enPassantTarget ? {...enPassantTarget} : null, enPassant: selectedMove.enPassant, castlingRightsAfter: {...castlingRights}, enPassantTargetAfter: enPassantTarget ? {...enPassantTarget} : null, halfmoveClockBefore: halfmoveClockBefore, halfMoveClockAfter: halfMoveClock, notation: notation})
    enPassant = null
    if(movingPiece[1] === "P" && Math.abs(row - fromRow) === 2) {
        enPassantTarget = {row: (row + fromRow) / 2, col: col}
    }
    board[row][col] = board[fromRow][fromCol]
    if(movingPiece[1] === "P" && (row === 0 || row === 7)) {
        if(isBot) {
            board[row][col] = movingPiece[0] + "Q"
            moveHistory[moveHistory.length - 1].notation += "=Q"
        } else {
            showPromotionMenu(row, col)
            return
        }
    }
    if(selectedMove.enPassant) {
        board[fromRow][col] = null
    }
    if(selectedMove.castle === "kingSide") {
        board[row][5] = board[row][7]
        borad[row][7] = null
    }
    if(selectedMove.castle === "queenSide") {
        board[row][3] = board[row][0]
        board[row][0] = null
    }
    board[fromRow][fromCol]
    if(movingPiece === "wR" && from === 7 && fromCol === 7) {
        castlingRights.whiteKingSide = false
    }
    if(movingPiece === "wR" && fromRow === 7 && fromCol === 0) {
        castlingRights.whiteQueenSide = false
    }
    if(movingPiece === "bR" && fromRow === 0 && fromCol === 7) {
        castlingRights.blackKingSide = false
    }
    if(movingPiece === "bR" && fromRow === 0 && fromCol === 0) {
        castlingRights.blackQueenSide = false
    }
    if(movingPiece === "wK") {
        castlingRights.whiteKingSide = false
        castlingRights.whiteQueenSide = false
    }
    if(movingPiece === "bK") {
        castlingRights.blackKingSide = false
        castlingRights.blackQueenSide = false
    }
    if(capturedPiece === "wR" && row === 7 && col === 7) {
        castlingRights.whiteKingSide = false
    }
    if(capturedPiece === "wR" && row === 7 && col === 0) {
        castlingRights.whiteQueenSide = false
    }
    if(capturedPiece === "bR" && row === 0 && col === 7) {
        castlingRights.blackKingSide = false
    }
    if(capturedPiece === "bR" && row === 0 && col === 0) {
        castlingRights.blackQueenSide = false
    }
    moveHistory[moveHistory.length - 1].castlingRightsAfter = {...castlingRights}
    moveHistory[moveHistory.length - 1].enPassantTargetAfter = enPassantTarget ? {...enPassantTarget} : null
    currentTurn = currentTurn === "w" ? "b" : "w"
    const opponentColor = currentTurn
    const inCheck = isKingInCheck(board, opponentColor)
    const hasMoves = hasAnyLegalMoves(board, opponentColor, castlingRights, enPassantTarget)
    if(inCheck) {
        moveHistory[moveHistory.length - 1].notation += hasMoves ? "+" : "#"
    }
    selectedSquare = null
    possibleMoves = []
    updateMoveHistory()
    createBoard()
}

function showPromotionMenu(color, row, col) {
    promotionPending = true
    promotionSquare = {row, col}
    const choices = ["Q", "R", "B", "N"]
    const menu = document.createElement("div")
    menu.classList.add("promotionMenu")
    choices.forEach(choice => {
        const button = document.createElement("button") 
        button.textContent = getPieceSymbol(color + choice)
        button.addEventListener("click", function() {
            board[row][col] = color + choice
            const lastMove = moveHistory[moveHistory.length - 1]
            lastMove.promotionChoice = choice
            lastMove.notation += "=" + choice
            updateMoveHistory()
            currentTurn = currentTurn === "w" ? "b" : "w"
            const opponentInCheck = isKingInCheck(board, currentTurn)
            const opponentHasMoves = hasAnyLegalMoves(board, currentTurn, castlingRights, enPassantTarget)
            if(opponentInCheck && !opponentHasMoves) {
                lastMove.notation += "#"
            } else if(opponentInCheck) {
                lastMove.notation += "+"
            }
            updateMoveHistory()
            promotionPending = false
            promotionSquare = null
            menu.remove()
            positionHistory.push(getPositionKey())
            if(checkThreefoldRepetition() || checkFiftyMoveRule() || checkSeventyFiveMoveRule()) {
                createBoard()
                return
            }
            createBoard()
            checkGameOver()
        })
        menu.appendChild(button)
    })
    document.body.appendChild(menu

    )
}

function getSquareName(row, col) {
    const files = ["a", "b", "c", "d", "e", "f", "g", "h"]
    const rank = 8 - row
    return files[col] + rank
}

function getMoveNotation(piece, fromRow, fromCol, toRow, toCol, capturedPiece) {
    const files = ["a", "b", "c", "d", "e", "f", "g", "h"]
    const pieceType = piece[1]
    const destination = getSquareName(toRow, toCol)
    if(pieceType === "P") {
        if(capturedPiece) {
            return files[toCol] + "x" + destination
        }
        return destination
    }
    const symbols = {K: "K", Q: "Q", R: "R", B: "B", N: "N"}
    let notation = symbols[pieceType]
    const otherPieces = []
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const otherPiece = board[row][col]
            if(otherPiece && otherPiece === piece && (row !== fromRow || col !== fromCol)) {
                const moves = getLegalMoves(board, row, col, castlingRights, enPassantTarget)
                if(moves.some(move => move.row === toRow && move.col === toCol)) {
                    otherPieces.push({row, col})
                }
            }
        }
    }
    if(otherPieces.length > 0) {
        const sameFile = otherPieces.some(other => other.col === fromCol)
        const sameRank = otherPieces.some(other => other.row === fromRow)
        if(!sameFile) {
            notation += files[fromCol]
        } else if(!sameRank) {
            notation += (8 - fromRow)
        } else {
            notation += files[fromCol] + (8 - fromRow)
        }
    }
    if(capturedPiece) {
        notation += "x"
    }
    notation += destination
    return notation
}

function checkFiftyMoveRule() {
    console.log("Half-move clock:", halfMoveClock)
    if(halfMoveClock >= 100) {
        gameOver = true
        gameMessage.textContent = "Draw by 50-move rule"
        return true
    }  
    return false
}

function checkSeventyFiveMoveRule() {
    if(halfMoveClock >= 150) {
        gameOver = true
        gameMessage.textContent = "Draw by 75 move rule"
        return true
    }
    return false
}

function makeBotMove() {
    if(gameOver || currentTurn !== "b") {
        return
    }
    const move = getBestMove(board, 2, castlingRights, enPassantTarget)
    if(!move) {
        return
    }
    console.log("bot chose", move)
}