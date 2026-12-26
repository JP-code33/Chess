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