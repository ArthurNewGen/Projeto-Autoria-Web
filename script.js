// ========================================
// VARIÁVEIS GLOBAIS E CONFIGURAÇÃO
// ========================================

let currentUser = null;
let allData = [];
let recordCount = 0;
let currentAttachments = [];

// Configuração padrão da plataforma
const defaultConfig = {
    platform_name: "Semente do Saber",
    welcome_message: "Bem-vindo à nossa plataforma educacional!",
    footer_text: "© 2025 Plataforma Educacional"
};

// ========================================
// INICIALIZAÇÃO E CONFIGURAÇÃO DOS SDKs
// ========================================

// Handler para gerenciar dados do SDK
const dataHandler = {
    onDataChanged(data) {
        allData = data;
        recordCount = data.length;
        updateUI();
    }
};

// Inicialização da aplicação e SDKs
async function initializeApp() {
    // Inicializar Data SDK
    if (window.dataSdk) {
        const result = await window.dataSdk.init(dataHandler);
        if (!result.isOk) {
            console.error("Failed to initialize data SDK");
        }
    }

    // Inicializar Element SDK
    if (window.elementSdk) {
        window.elementSdk.init({
            defaultConfig,
            render: async (config) => {
                document.getElementById('platform-name').textContent = config.platform_name || defaultConfig.platform_name;
                document.getElementById('welcome-message').textContent = config.welcome_message || defaultConfig.welcome_message;
                document.getElementById('footer-text').textContent = config.footer_text || defaultConfig.footer_text;
            },
            mapToCapabilities: (config) => ({
                recolorables: [],
                borderables: [],
                fontEditable: undefined,
                fontSizeable: undefined
            }),
            mapToEditPanelValues: (config) => new Map([
                ["platform_name", config.platform_name || defaultConfig.platform_name],
                ["welcome_message", config.welcome_message || defaultConfig.welcome_message],
                ["footer_text", config.footer_text || defaultConfig.footer_text]
            ])
        });
    }
}

// ========================================
// NAVEGAÇÃO ENTRE PÁGINAS
// ========================================

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.add('hidden'));
    document.getElementById(pageId + '-page').classList.remove('hidden');
}

// ========================================
// SISTEMA DE AUTENTICAÇÃO
// ========================================

async function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    // Buscar usuário nos dados armazenados
    const user = allData.find(item => item.type === 'user' && item.email === email);
    
    if (user) {
        currentUser = user;
        updateUserInterface();
        showPage('home');
        document.getElementById('login-form').reset();
        showMessage("Login realizado com sucesso!", "success");
    } else {
        // Criar login demo para testes
        currentUser = {
            name: email.split('@')[0],
            email: email,
            role: 'student'
        };
        updateUserInterface();
        showPage('home');
        document.getElementById('login-form').reset();
        showMessage("Login realizado com sucesso!", "success");
    }
}

async function handleRegister(event) {
    event.preventDefault();
    
    if (recordCount >= 999) {
        showMessage("Limite máximo de 999 registros atingido. Não é possível criar novos usuários.", "error");
        return;
    }

    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const role = document.getElementById('register-role').value;

    const userData = {
        id: generateId(),
        type: 'user',
        name: name,
        email: email,
        role: role,
        timestamp: new Date().toISOString()
    };

    let success = false;
    
    if (window.dataSdk) {
        try {
            const result = await window.dataSdk.create(userData);
            if (result.isOk) {
                success = true;
            }
        } catch (error) {
            console.error("SDK error:", error);
        }
    }
    
    // Fallback: sempre permitir registro para demo
    if (!success) {
        allData.push(userData);
        recordCount = allData.length;
        success = true;
    }

    if (success) {
        currentUser = userData;
        updateUserInterface();
        showPage('home');
        document.getElementById('register-form').reset();
        showMessage("Cadastro realizado com sucesso!", "success");
    } else {
        showMessage("Erro ao realizar cadastro. Tente novamente.", "error");
    }
}

function logout() {
    currentUser = null;
    updateUserInterface();
    showPage('home');
}

function updateUserInterface() {
    const userInfo = document.getElementById('user-info');
    const loginBtn = document.getElementById('login-btn');
    const userName = document.getElementById('user-name');
    const teacherControls = document.getElementById('teacher-controls');

    if (currentUser) {
        userInfo.classList.remove('hidden');
        loginBtn.classList.add('hidden');
        userName.textContent = currentUser.name;
        
        if (currentUser.role === 'teacher') {
            teacherControls.classList.remove('hidden');
        } else {
            teacherControls.classList.add('hidden');
        }
    } else {
        userInfo.classList.add('hidden');
        loginBtn.classList.remove('hidden');
        teacherControls.classList.add('hidden');
    }
}

// ========================================
// GERENCIAMENTO DE CONTEÚDO
// ========================================

function showAddContent() {
    document.getElementById('add-content-form').classList.remove('hidden');
}

function hideAddContent() {
    document.getElementById('add-content-form').classList.add('hidden');
    document.getElementById('add-content-form').querySelector('form').reset();
    document.getElementById('assignment-fields').classList.add('hidden');
    currentAttachments = [];
    updateAttachmentsList();
}

async function handleAddContent(event) {
    event.preventDefault();
    
    if (recordCount >= 999) {
        showMessage("Limite máximo de 999 registros atingido. Não é possível adicionar mais conteúdo.", "error");
        return;
    }

    const subject = document.getElementById('content-subject').value;
    const contentType = document.getElementById('content-type').value;
    const title = document.getElementById('content-title').value;
    const content = document.getElementById('content-text').value;

    const contentData = {
        id: generateId(),
        type: 'content',
        subject: subject,
        content_type: contentType,
        title: title,
        content: content,
        author: currentUser ? currentUser.name : 'Anônimo',
        timestamp: new Date().toISOString(),
        attachments: JSON.stringify(currentAttachments)
    };

    // Adicionar campos específicos para tarefas
    if (contentType === 'assignment') {
        const dueDate = document.getElementById('due-date').value;
        const maxPoints = document.getElementById('max-points').value;
        const submissionType = document.getElementById('submission-type').value;

        contentData.due_date = dueDate || null;
        contentData.max_points = maxPoints ? parseInt(maxPoints) : null;
        contentData.submission_type = submissionType || 'text';
    }

    let success = false;
    
    if (window.dataSdk) {
        try {
            const result = await window.dataSdk.create(contentData);
            if (result.isOk) {
                success = true;
            }
        } catch (error) {
            console.error("SDK error:", error);
        }
    }
    
    // Fallback
    if (!success) {
        allData.push(contentData);
        recordCount = allData.length;
        updateUI();
        success = true;
    }

    if (success) {
        hideAddContent();
        showMessage("Conteúdo adicionado com sucesso!", "success");
    } else {
        showMessage("Erro ao adicionar conteúdo. Tente novamente.", "error");
    }
}

function showSubjectContent(subject) {
    const subjectContent = document.getElementById('subject-content');
    const subjectTitle = document.getElementById('subject-title');
    const contentList = document.getElementById('content-list');

    const subjectNames = {
        'matematica': 'Matemática',
        'fisica': 'Física',
        'quimica': 'Química'
    };

    subjectTitle.textContent = subjectNames[subject];
    
    const contents = allData.filter(item => item.type === 'content' && item.subject === subject);
    
    contentList.innerHTML = '';
    if (contents.length === 0) {
        contentList.innerHTML = '<p class="text-gray-600">Nenhum conteúdo disponível ainda.</p>';
    } else {
        contents.forEach(content => {
            const contentDiv = document.createElement('div');
            const isAssignment = content.content_type === 'assignment';
            const borderColor = isAssignment ? 'border-red-400' : content.content_type === 'announcement' ? 'border-blue-400' : 'border-primary';
            
            contentDiv.className = `bg-gray-50 rounded-lg p-4 border-l-4 ${borderColor}`;
            
            let typeIcon = '📚';
            let typeName = 'Material';
            if (content.content_type === 'assignment') {
                typeIcon = '📝';
                typeName = 'Tarefa';
            } else if (content.content_type === 'announcement') {
                typeIcon = '📢';
                typeName = 'Comunicado';
            }

            let attachmentsHtml = '';
            if (content.attachments) {
                try {
                    const attachments = JSON.parse(content.attachments);
                    if (attachments.length > 0) {
                        attachmentsHtml = `
                            <div class="mt-3 p-3 bg-white rounded border attachment-item">
                                <h5 class="font-medium text-dark mb-2">📎 Anexos:</h5>
                                <div class="space-y-1">
                                    ${attachments.map(att => `
                                        <a href="${att.url}" target="_blank" rel="noopener noreferrer" class="block text-primary hover:underline text-sm">
                                            ${att.name}
                                        </a>
                                    `).join('')}
                                </div>
                            </div>
                        `;
                    }
                } catch (e) {
                    // JSON inválido, ignorar
                }
            }

            let assignmentInfo = '';
            if (isAssignment) {
                assignmentInfo = `
                    <div class="mt-3 p-3 bg-red-50 rounded border border-red-200">
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                            ${content.due_date ? `<div><strong>Entrega:</strong> ${formatDate(content.due_date)}</div>` : ''}
                            ${content.max_points ? `<div><strong>Pontos:</strong> ${content.max_points}</div>` : ''}
                            ${content.submission_type ? `<div><strong>Tipo:</strong> ${content.submission_type === 'text' ? 'Texto' : content.submission_type === 'file' ? 'Arquivo' : 'Texto e Arquivo'}</div>` : ''}
                        </div>
                    </div>
                `;
            }

            contentDiv.innerHTML = `
                <div class="flex items-start justify-between mb-2">
                    <h4 class="font-semibold text-dark">${content.title}</h4>
                    <span class="text-xs bg-gray-200 px-2 py-1 rounded">${typeIcon} ${typeName}</span>
                </div>
                <p class="text-gray-700 mb-2">${content.content}</p>
                ${assignmentInfo}
                ${attachmentsHtml}
                <div class="flex justify-between items-center text-sm text-gray-500 mt-3">
                    <span>Por: ${content.author}</span>
                    <span>${formatDate(content.timestamp)}</span>
                </div>
                <button onclick="showComments('${content.id}')" class="mt-2 text-dark hover:underline text-sm">Ver comentários</button>
                <div id="comments-${content.id}" class="hidden mt-4 space-y-2"></div>
                <div class="mt-4">
                    <textarea id="comment-${content.id}" placeholder="Adicione um comentário..." class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm form-input"></textarea>
                    <button onclick="addComment('${content.id}')" class="mt-2 bg-primary text-dark px-3 py-1 rounded text-sm hover:bg-opacity-90 hover-scale">Comentar</button>
                </div>
            `;
            contentList.appendChild(contentDiv);
        });
    }
    
    subjectContent.classList.remove('hidden');
}

function hideSubjectContent() {
    document.getElementById('subject-content').classList.add('hidden');
}

// ========================================
// SISTEMA DE COMENTÁRIOS
// ========================================

function showComments(contentId) {
    const commentsDiv = document.getElementById(`comments-${contentId}`);
    const comments = allData.filter(item => item.type === 'comment' && item.parent_id === contentId);
    
    commentsDiv.innerHTML = '';
    comments.forEach(comment => {
        const commentDiv = document.createElement('div');
        commentDiv.className = 'bg-white rounded p-3 border border-gray-200 card-shadow';
        commentDiv.innerHTML = `
            <p class="text-gray-700 text-sm">${comment.content}</p>
            <div class="text-xs text-gray-500 mt-1">
                <span>${comment.author}</span> • <span>${formatDate(comment.timestamp)}</span>
            </div>
        `;
        commentsDiv.appendChild(commentDiv);
    });
    
    commentsDiv.classList.remove('hidden');
}

async function addComment(contentId) {
    if (recordCount >= 999) {
        showMessage("Limite máximo de 999 registros atingido. Não é possível adicionar comentários.", "error");
        return;
    }

    const textarea = document.getElementById(`comment-${contentId}`);
    const content = textarea.value.trim();
    
    if (!content) return;

    const commentData = {
        id: generateId(),
        type: 'comment',
        content: content,
        author: currentUser ? currentUser.name : 'Anônimo',
        parent_id: contentId,
        timestamp: new Date().toISOString()
    };

    let success = false;
    
    if (window.dataSdk) {
        try {
            const result = await window.dataSdk.create(commentData);
            if (result.isOk) {
                success = true;
            }
        } catch (error) {
            console.error("SDK error:", error);
        }
    }
    
    // Fallback
    if (!success) {
        allData.push(commentData);
        recordCount = allData.length;
        success = true;
    }

    if (success) {
        textarea.value = '';
        showComments(contentId);
    } else {
        showMessage("Erro ao adicionar comentário. Tente novamente.", "error");
    }
}

// ========================================
// SISTEMA DE FÓRUM
// ========================================

function showNewTopic() {
    document.getElementById('new-topic-form').classList.remove('hidden');
}

function hideNewTopic() {
    document.getElementById('new-topic-form').classList.add('hidden');
    document.getElementById('new-topic-form').querySelector('form').reset();
}

async function handleNewTopic(event) {
    event.preventDefault();
    
    if (recordCount >= 999) {
        showMessage("Limite máximo de 999 registros atingido. Não é possível criar novos tópicos.", "error");
        return;
    }

    const title = document.getElementById('topic-title').value;
    const content = document.getElementById('topic-content').value;

    const topicData = {
        id: generateId(),
        type: 'topic',
        title: title,
        content: content,
        author: currentUser ? currentUser.name : 'Anônimo',
        timestamp: new Date().toISOString()
    };

    let success = false;
    
    if (window.dataSdk) {
        try {
            const result = await window.dataSdk.create(topicData);
            if (result.isOk) {
                success = true;
            }
        } catch (error) {
            console.error("SDK error:", error);
        }
    }
    
    // Fallback
    if (!success) {
        allData.push(topicData);
        recordCount = allData.length;
        updateUI();
        success = true;
    }

    if (success) {
        hideNewTopic();
        showMessage("Discussão criada com sucesso!", "success");
    } else {
        showMessage("Erro ao criar discussão. Tente novamente.", "error");
    }
}

// ========================================
// SISTEMA DE FAQ
// ========================================

function toggleFaq(faqId) {
    const faqContent = document.getElementById(`faq-${faqId}`);
    faqContent.classList.toggle('hidden');
}

// ========================================
// GERENCIAMENTO DE ANEXOS
// ========================================

function addAttachment() {
    const urlInput = document.getElementById('attachment-url');
    const nameInput = document.getElementById('attachment-name');
    const url = urlInput.value.trim();
    const name = nameInput.value.trim();

    if (!url || !name) {
        showMessage("Por favor, preencha o link e o nome do arquivo.", "error");
        return;
    }

    // Validar formato da URL
    try {
        new URL(url);
    } catch (e) {
        showMessage("Por favor, insira um link válido.", "error");
        return;
    }

    const attachment = { url, name };
    currentAttachments.push(attachment);
    
    updateAttachmentsList();
    
    // Limpar campos
    urlInput.value = '';
    nameInput.value = '';
}

function removeAttachment(index) {
    currentAttachments.splice(index, 1);
    updateAttachmentsList();
}

function updateAttachmentsList() {
    const attachmentsList = document.getElementById('attachments-list');
    attachmentsList.innerHTML = '';

    currentAttachments.forEach((attachment, index) => {
        const attachmentDiv = document.createElement('div');
        attachmentDiv.className = 'flex items-center justify-between bg-white p-3 rounded-lg border attachment-item';
        attachmentDiv.innerHTML = `
            <div class="flex items-center space-x-3">
                <span class="text-primary">📎</span>
                <div>
                    <p class="font-medium text-dark">${attachment.name}</p>
                    <p class="text-sm text-gray-500">${attachment.url}</p>
                </div>
            </div>
            <button type="button" onclick="removeAttachment(${index})" class="text-red-500 hover:text-red-700 hover-scale">
                <span class="text-lg">×</span>
            </button>
        `;
        attachmentsList.appendChild(attachmentDiv);
    });
}

// ========================================
// FUNÇÕES UTILITÁRIAS
// ========================================

function generateId() {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

function formatDate(timestamp) {
    return new Date(timestamp).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 message-slide-in ${
        type === 'success' ? 'bg-primary text-dark' : 'bg-red-500 text-white'
    }`;
    messageDiv.textContent = message;
    document.body.appendChild(messageDiv);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 3000);
}

function updateUI() {
    // Atualizar tópicos do fórum
    const forumTopics = document.getElementById('forum-topics');
    const topics = allData.filter(item => item.type === 'topic');
    
    forumTopics.innerHTML = '';
    topics.forEach(topic => {
        const topicDiv = document.createElement('div');
        topicDiv.className = 'bg-light rounded-lg shadow-lg p-6 border-2 border-primary card-shadow';
        topicDiv.innerHTML = `
            <h3 class="text-xl font-semibold text-dark mb-2">${topic.title}</h3>
            <p class="text-gray-700 mb-4">${topic.content}</p>
            <div class="flex justify-between items-center text-sm text-gray-500 mb-4">
                <span>Por: ${topic.author}</span>
                <span>${formatDate(topic.timestamp)}</span>
            </div>
            <button onclick="showComments('${topic.id}')" class="text-primary hover:underline">Ver respostas</button>
            <div id="comments-${topic.id}" class="hidden mt-4 space-y-2"></div>
            <div class="mt-4">
                <textarea id="comment-${topic.id}" placeholder="Adicione uma resposta..." class="w-full px-3 py-2 border border-gray-300 rounded-lg form-input"></textarea>
                <button onclick="addComment('${topic.id}')" class="mt-2 bg-primary text-dark px-4 py-2 rounded-lg hover:bg-opacity-90 hover-scale">Responder</button>
            </div>
        `;
        forumTopics.appendChild(topicDiv);
    });
}

// ========================================
// INICIALIZAÇÃO E EVENT LISTENERS
// ========================================

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    
    // Event listener para mudança de tipo de conteúdo
    const contentTypeSelect = document.getElementById('content-type');
    if (contentTypeSelect) {
        contentTypeSelect.addEventListener('change', function() {
            const assignmentFields = document.getElementById('assignment-fields');
            if (this.value === 'assignment') {
                assignmentFields.classList.remove('hidden');
            } else {
                assignmentFields.classList.add('hidden');
            }
        });
    }
});