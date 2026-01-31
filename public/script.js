document.addEventListener('DOMContentLoaded', () => {
    // Theme switcher logic
    const themeToggle = document.getElementById('theme-toggle');
    const body = document.body;
    const sunIcon = document.getElementById('sun-icon');
    const moonIcon = document.getElementById('moon-icon');
    // Helper to update icon visibility
    function updateThemeIcons() {
        if (body.classList.contains('dark-mode')) {
            sunIcon.style.display = 'block';
            moonIcon.style.display = 'none';
        } else {
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'block';
        }
    }
    // Helper to update Bootstrap classes for dark mode
    function updateBootstrapDarkMode() {
        const chatbotCard = document.querySelector('.chatbot');
        const chatBox = document.getElementById('chat-box');
        const chatForm = document.getElementById('chat-form');
        if (body.classList.contains('dark-mode')) {
            chatbotCard.classList.add('bg-dark', 'text-light');
            chatBox.classList.add('bg-dark');
            chatForm.classList.add('bg-dark');
        } else {
            chatbotCard.classList.remove('bg-dark', 'text-light');
            chatBox.classList.remove('bg-dark');
            chatForm.classList.remove('bg-dark');
        }
    }
    // Initial theme load
    if (localStorage.getItem('theme') === 'dark') {
        body.classList.add('dark-mode');
    } else {
        body.classList.remove('dark-mode');
    }
    updateThemeIcons();
    updateBootstrapDarkMode();
    themeToggle.addEventListener('click', () => {
        body.classList.toggle('dark-mode');
        localStorage.setItem('theme', body.classList.contains('dark-mode') ? 'dark' : 'light');
        updateThemeIcons();
        updateBootstrapDarkMode();
    });

    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatBox = document.getElementById('chat-box');

    let conversationHistory = [];

    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const userMessage = userInput.value.trim();
        if (!userMessage) return;

        addMessage(userMessage, true);
        conversationHistory.push({ role: 'user', text: userMessage });
        userInput.value = '';
        chatBox.scrollTop = chatBox.scrollHeight;

        const thinkingMessage = addTypingIndicator();

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ conversation: conversationHistory }),
            });

            if (!res.ok) {
                thinkingMessage.innerHTML = 'Failed to get response from server.';
                return;
            }

            const data = await res.json();
            thinkingMessage.remove();

            if (data && data.result) {
                addMessage(data.result, false);
                conversationHistory.push({ role: 'model', text: data.result });
            } else {
                addMessage('Sorry, no response received.', false);
            }
        } catch (error) {
            thinkingMessage.remove();
            addMessage('Failed to get response from server.', false);
            console.error('Error:', error);
        }
    });

    function addMessage(text, isUser) {
        const messageWrapper = document.createElement('div');
        messageWrapper.classList.add('message', isUser ? 'user-message' : 'bot-message');

        const messageContent = document.createElement('div');
        messageContent.classList.add('message-content');
        
        messageContent.innerHTML = isUser ? text : parseResponse(text);

        messageWrapper.appendChild(messageContent);
        chatBox.appendChild(messageWrapper);
        chatBox.scrollTop = chatBox.scrollHeight;
        return messageWrapper;
    }

    function addTypingIndicator() {
        const indicator = addMessage('', false);
        indicator.querySelector('.message-content').innerHTML = `
            <div class="typing-indicator">
                <span></span><span></span><span></span>
            </div>
        `;
        return indicator;
    }

    function parseResponse(text) {
        // Convert multiline code blocks
        let html = text.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
        // Convert inline code
        html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
        // Convert bold text
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // Convert bullet points (unordered lists)
        html = html.replace(/^\s*[\*-]\s*(.*)/gm, '<li>$1</li>');
        html = html.replace(/<\/li><li>/g, '</li><li>'); // Join adjacent list items
        html = html.replace(/<li>/g, '<ul><li>');
        html = html.replace(/<\/li>/g, '</li></ul>');
        html = html.replace(/<\/ul>\s*<ul>/g, '');
        // Convert numbered lists (ordered lists)
        html = html.replace(/^\s*\d+\.\s*(.*)/gm, '<li>$1</li>');
        html = html.replace(/<\/li><li>/g, '</li><li>'); // Join adjacent list items
        html = html.replace(/<li>/g, '<ol><li>');
        html = html.replace(/<\/li>/g, '</li></ol>');
        html = html.replace(/<\/ol>\s*<ol>/g, '');
        // Convert newlines to breaks, but not inside lists or code
        html = html.replace(/\n/g, '<br>');
        // Clean up extra breaks around lists
        html = html.replace(/<br><ul>/g, '<ul>');
        html = html.replace(/<\/ul><br>/g, '</ul>');
        html = html.replace(/<br><ol>/g, '<ol>');
        html = html.replace(/<\/ol><br>/g, '</ol>');
        return html;
    }
});