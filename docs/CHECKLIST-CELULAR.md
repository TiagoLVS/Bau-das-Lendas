# Validação física da RA — pendente

Nenhum teste abaixo foi aprovado em aparelho físico nesta auditoria. Chrome com viewport de celular e câmera sintética não comprova Android/iPhone.

Preencher modelo/aparelho, sistema, navegador, data, domínio HTTPS e resultado de cada item. Preferencialmente testar Android/Chrome e iPhone/Safari. Configurar proxy `/api`, `COOKIE_SECURE=true` e a origem HTTPS exata em `ALLOWED_ORIGINS`. Gerar o QR 02 com o mesmo domínio público; `localhost` do computador não é acessível como localhost no telefone.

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
| Três faces, leitura da história e arte/fallback corretos | PENDENTE | PENDENTE |
| ESCANEAR NOVAMENTE exige afastar e reenquadrar; nova carta sem repetição | PENDENTE | PENDENTE |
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
