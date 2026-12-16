# Validação física da RA — pendente

Nenhum teste abaixo foi aprovado em aparelho físico nesta auditoria. Chrome com viewport de celular e câmera sintética não comprova Android/iPhone.

Preencher modelo/aparelho, sistema, navegador, data, domínio HTTPS e resultado de cada item. Preferencialmente testar Android/Chrome e iPhone/Safari. Configurar proxy `/api`, `COOKIE_SECURE=true` e a origem HTTPS exata em `ALLOWED_ORIGINS`. O telefone precisa abrir a **versão normal** (contas, API e PostgreSQL) por um endereço HTTPS de teste acessível no aparelho — não a apresentação do Pages, que é outro modo e não valida persistência nem API. `localhost` do computador não é acessível como localhost no telefone, e HTTP simples pelo IP local não é contexto seguro: a câmera não abre assim. Para o baú, entrar com uma conta de teste e abrir **Minha conta → Meu QR do baú** nesse mesmo endereço; é esse QR pessoal que concede cartas (o QR de teste só confirma a leitura; antigos QR 01/02, QR de outra conta e QR da apresentação não concedem carta no normal).

| Verificação | Android físico | iPhone físico |
| --- | --- | --- |
| QR do baú da conta (Meu QR do baú) abre o domínio HTTPS correto e leva ao login quando necessário | PENDENTE | PENDENTE |
| QR de teste: "QR de teste lido ✓" com várias leituras por segundo; nunca abre o baú | PENDENTE | PENDENTE |
| Permissão de câmera concedida e câmera traseira ativa | PENDENTE | PENDENTE |
| Permissão negada: mensagem clara, nova tentativa após liberar permissão | PENDENTE | PENDENTE |
| QR de outra conta (aviso), antigo QR 01/02, QR de outro domínio ou outra imagem não invocam o baú | PENDENTE | PENDENTE |
| QR do baú da conta reconhecido por inteiro, em papel e outra tela | PENDENTE | PENDENTE |
| Baú acompanha posição/rotação; escala coerente em distâncias e ângulos diferentes | PENDENTE | PENDENTE |
| Perda breve do marcador não causa saltos excessivos; perda prolongada oculta o baú | PENDENTE | PENDENTE |
| Reenquadramento recupera o baú sem sortear automaticamente | PENDENTE | PENDENTE |
| Retrato/paisagem, recorte do vídeo e posição dos controles corretos | PENDENTE | PENDENTE |
| ABRIR BAÚ abre tampa, revela e anima a carta | PENDENTE | PENDENTE |
| Duas faces: arte oficial inteira na frente, relato resumido legível no verso; virar entre as faces; painel Fontes abre e fecha dentro da carta; selecionar texto ou tocar link não vira a carta | PENDENTE | PENDENTE |
| ESCANEAR NOVAMENTE e reenquadrar o marcador não sorteiam sozinhos; abrir de novo no mesmo dia mostra o aviso da cota diária (uma carta nova por dia, fuso America/Sao_Paulo); outra carta só quando o servidor indicar disponibilidade, sem repetição | PENDENTE | PENDENTE |
| Falha de rede: mensagem, retry com mesma abertura, sem carta local falsa | PENDENTE | PENDENTE |
| Carta persiste no Grimório após reload, fechar navegador, logout e novo login | PENDENTE | PENDENTE |
| Outra conta mantém coleção própria; sessão expirada solicita login | PENDENTE | PENDENTE |
| Retorno à aba e saída da RA liberam/retomam câmera corretamente | PENDENTE | PENDENTE |
| Desempenho, aquecimento, iluminação baixa, reflexo e QR pequeno aceitáveis | PENDENTE | PENDENTE |
| Site abre na entrada direta (etapa 16: título, **Abrir câmera**, **Ver álbum**, progresso e última carta; sem "Entrar na casa"); cabeçalho Início · Álbum · Câmera e conta legíveis em retrato e paisagem, sem rolagem lateral | PENDENTE | PENDENTE |
| Etapa 16: a casa **não** aparece no celular (nem "Entrar na casa", nem carregamento da casa); a entrada fica parada em repouso; depois de uma carta, o destaque abre a posição no Álbum; aquecimento e bateria anotados | PENDENTE | PENDENTE |
| Câmera sem conta: INICIAR CÂMERA mostra o vídeo após a permissão, sem ler o QR; "Entrar para ler o QR" volta à câmera logado e o QR passa a ser lido | PENDENTE | PENDENTE |
| Câmera: negar a permissão uma vez (mensagem e TENTAR NOVAMENTE); sair da página apaga a luz da câmera | PENDENTE | PENDENTE |
| Álbum e Câmera abrem e fecham sem perder a coleção; Início volta à entrada direta; trocar de aba e voltar mantém a entrada (sem casa) | PENDENTE | PENDENTE |
| Álbum: capa legível, folhas, leitura da carta e Fechar alcançável | PENDENTE | PENDENTE |
| Baú GLB aparece (não o geométrico) e a tampa abre para trás | PENDENTE | PENDENTE |
| "Ativar movimento": permissão (iPhone), inclinação suave até ~10°, desativar e fechar | PENDENTE | PENDENTE |
| Movimento reduzido do sistema mantém a inclinação da carta desligada (a casa não existe no celular desde a etapa 16) | PENDENTE | PENDENTE |

Registrar evidências e falhas. Não trocar o rastreador antes de medir o problema no aparelho real. A estimativa atual usa câmera não calibrada; estabilidade e escala dependem dessa validação.

Roteiro curto para celular antigo e o que já foi verificado por emulação: [DESEMPENHO.md](DESEMPENHO.md).
