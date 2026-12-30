-- =============================================================================
-- Reorganiza as categorias na árvore padronizada (dez/2026).
--
-- Uso (rode primeiro num branch/snapshot Neon de dev, e faça backup antes):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1
--   \i scripts/data/2026-12-recategorize.sql
--   -- confira os SELECTs do fim e então, na MESMA sessão:
--   COMMIT;      -- ou ROLLBACK;
--
-- O script abre uma transação e NÃO faz commit. Não use `psql -f`: o psql sai ao fim do
-- arquivo, a conexão fecha e o Postgres desfaz a transação, mesmo com as conferências ok.
--
-- O que faz:
--   1. Cria a árvore nova (grupos de nível 0 e folhas de nível 1).
--   2. Mapeia cada categoria antiga (pelo caminho "Pai/Filho") para uma folha nova.
--      Aborta se alguma categoria antiga ficar sem mapeamento.
--   3. Move os lançamentos, compras, estornos, recorrências, histórico de comerciantes
--      e sugestões de pendências para a folha nova.
--   4. Apaga as categorias antigas.
-- =============================================================================

BEGIN;

-- 1. Árvore nova ---------------------------------------------------------------
CREATE TEMP TABLE new_cat (
  key        text PRIMARY KEY,           -- "Grupo" ou "Grupo/Folha"
  name       text NOT NULL,
  parent_key text REFERENCES new_cat(key),
  id         text NOT NULL DEFAULT gen_random_uuid()::text
) ON COMMIT DROP;

INSERT INTO new_cat (key, name, parent_key) VALUES
  ('Moradia', 'Moradia', NULL),
  ('Alimentação', 'Alimentação', NULL),
  ('Transporte', 'Transporte', NULL),
  ('Saúde e Bem-Estar', 'Saúde e Bem-Estar', NULL),
  ('Educação e Desenvolvimento', 'Educação e Desenvolvimento', NULL),
  ('Lazer e Estilo de Vida', 'Lazer e Estilo de Vida', NULL),
  ('Compras e Cuidados Pessoais', 'Compras e Cuidados Pessoais', NULL),
  ('Serviços Financeiros e Obrigações', 'Serviços Financeiros e Obrigações', NULL),
  ('Investimentos e Acúmulo', 'Investimentos e Acúmulo', NULL),
  ('Receitas', 'Receitas', NULL);

INSERT INTO new_cat (key, name, parent_key)
SELECT parent || '/' || leaf, leaf, parent
FROM (VALUES
  -- 1. Moradia
  ('Moradia', 'Aluguel ou Financiamento Imobiliário'),
  ('Moradia', 'Condomínio'),
  ('Moradia', 'Energia Elétrica'),
  ('Moradia', 'Água e Saneamento'),
  ('Moradia', 'Gás'),
  ('Moradia', 'Internet e TV a Cabo'),
  ('Moradia', 'Telefonia Móvel'),
  ('Moradia', 'IPTU e Taxas Imobiliárias'),
  ('Moradia', 'Manutenção e Reparos Residenciais'),
  ('Moradia', 'Serviços Domésticos (Diarista / Faxina)'),
  ('Moradia', 'Outros'),
  -- 2. Alimentação
  ('Alimentação', 'Supermercado e Mercearia'),
  ('Alimentação', 'Feira, Açougue e Hortifrúti'),
  ('Alimentação', 'Restaurantes'),
  ('Alimentação', 'Delivery (iFood, Rappi, etc.)'),
  ('Alimentação', 'Padaria, Lanches e Cafeterias'),
  ('Alimentação', 'Suplementos Alimentares'),
  ('Alimentação', 'Outros'),
  -- 3. Transporte
  ('Transporte', 'Combustível'),
  ('Transporte', 'Aplicativos de Mobilidade (Uber, 99)'),
  ('Transporte', 'Transporte Público (Metrô, Ônibus, Trem)'),
  ('Transporte', 'Estacionamento e Zona Azul'),
  ('Transporte', 'Pedágio e Tags (Sem Parar, Veloe)'),
  ('Transporte', 'Manutenção e Revisão Veicular'),
  ('Transporte', 'Lavagem e Estética Automotiva'),
  ('Transporte', 'Seguro Auto'),
  ('Transporte', 'IPVA, Licenciamento e Multas'),
  ('Transporte', 'Financiamento ou Consórcio de Veículo'),
  ('Transporte', 'Outros'),
  -- 4. Saúde e Bem-Estar
  ('Saúde e Bem-Estar', 'Plano de Saúde e Odontológico'),
  ('Saúde e Bem-Estar', 'Farmácia e Medicamentos'),
  ('Saúde e Bem-Estar', 'Consultas Médicas'),
  ('Saúde e Bem-Estar', 'Exames Laboratoriais e de Imagem'),
  ('Saúde e Bem-Estar', 'Terapia e Psicologia'),
  ('Saúde e Bem-Estar', 'Dentista'),
  ('Saúde e Bem-Estar', 'Academia, Esportes e Personal Trainer'),
  ('Saúde e Bem-Estar', 'Outros'),
  -- 5. Educação e Desenvolvimento
  ('Educação e Desenvolvimento', 'Faculdade, Pós-graduação e MBA'),
  ('Educação e Desenvolvimento', 'Cursos Livres e Especializações'),
  ('Educação e Desenvolvimento', 'Idiomas'),
  ('Educação e Desenvolvimento', 'Livros, E-books e Audiobooks'),
  ('Educação e Desenvolvimento', 'Material Escolar / Escritório'),
  ('Educação e Desenvolvimento', 'Assinaturas Educacionais / Plataformas'),
  ('Educação e Desenvolvimento', 'Outros'),
  -- 6. Lazer e Estilo de Vida
  ('Lazer e Estilo de Vida', 'Assinaturas e Streaming (Netflix, Spotify, Prime, etc.)'),
  ('Lazer e Estilo de Vida', 'Cinema, Teatro, Shows e Eventos'),
  ('Lazer e Estilo de Vida', 'Bares, Baladas e Vida Noturna'),
  ('Lazer e Estilo de Vida', 'Viagens: Passagens Aéreas e Rodoviárias'),
  ('Lazer e Estilo de Vida', 'Viagens: Hospedagem (Hotel, Airbnb)'),
  ('Lazer e Estilo de Vida', 'Viagens: Passeios e Ingressos'),
  ('Lazer e Estilo de Vida', 'Hobbies e Jogos'),
  ('Lazer e Estilo de Vida', 'Outros'),
  -- 7. Compras e Cuidados Pessoais
  ('Compras e Cuidados Pessoais', 'Vestuário e Calçados'),
  ('Compras e Cuidados Pessoais', 'Acessórios e Relógios'),
  ('Compras e Cuidados Pessoais', 'Salão de Beleza, Barbearia e Estética'),
  ('Compras e Cuidados Pessoais', 'Cosméticos e Perfumaria'),
  ('Compras e Cuidados Pessoais', 'Eletrônicos e Gadgets'),
  ('Compras e Cuidados Pessoais', 'Móveis, Utilidades e Decoração'),
  ('Compras e Cuidados Pessoais', 'Presentes e Doações'),
  ('Compras e Cuidados Pessoais', 'Outros'),
  -- 8. Serviços Financeiros e Obrigações
  ('Serviços Financeiros e Obrigações', 'Tarifas Bancárias e TED/DOC'),
  ('Serviços Financeiros e Obrigações', 'Anuidade de Cartão de Crédito'),
  ('Serviços Financeiros e Obrigações', 'Juros, Mora e Multas Contratuais'),
  ('Serviços Financeiros e Obrigações', 'IOF e Taxas de Câmbio'),
  ('Serviços Financeiros e Obrigações', 'Imposto de Renda (DARF / Carnê-Leão)'),
  ('Serviços Financeiros e Obrigações', 'Seguros (Vida, Residencial, Celular)'),
  ('Serviços Financeiros e Obrigações', 'Contabilidade e Serviços Jurídicos'),
  ('Serviços Financeiros e Obrigações', 'Pensão Alimentícia'),
  ('Serviços Financeiros e Obrigações', 'Outros'),
  -- 10. Investimentos e Acúmulo
  ('Investimentos e Acúmulo', 'Aportes em Renda Fixa / Variável'),
  ('Investimentos e Acúmulo', 'Reserva de Emergência'),
  ('Investimentos e Acúmulo', 'Previdência Privada'),
  ('Investimentos e Acúmulo', 'Compra de Pontos ou Milhas Aéreas'),
  -- 11. Receitas
  ('Receitas', 'Salário'),
  ('Receitas', '13º e Férias'),
  ('Receitas', 'Bônus e PLR'),
  ('Receitas', 'Aluguel Recebido'),
  ('Receitas', 'Reembolsos e Devoluções'),
  ('Receitas', 'Rendimentos'),
  ('Receitas', 'Outras Receitas')
) AS t(parent, leaf);

-- 2. Mapeamento antigo -> novo ---------------------------------------------------
CREATE TEMP TABLE cat_map (
  old_path text PRIMARY KEY,             -- "Raiz" ou "Raiz/Filha", nomes atuais
  new_key  text NOT NULL REFERENCES new_cat(key)
) ON COMMIT DROP;

INSERT INTO cat_map (old_path, new_key) VALUES
  -- Alimentação
  ('Alimentação',                         'Alimentação/Outros'),
  ('Alimentação/Açougue',                 'Alimentação/Feira, Açougue e Hortifrúti'),
  ('Alimentação/Cafés/Sorvete',           'Alimentação/Padaria, Lanches e Cafeterias'),
  ('Alimentação/Doceria',                 'Alimentação/Padaria, Lanches e Cafeterias'),
  ('Alimentação/Embalagem',               'Alimentação/Outros'),
  ('Alimentação/Empório',                 'Alimentação/Supermercado e Mercearia'),
  ('Alimentação/Encomenda',               'Alimentação/Outros'),
  ('Alimentação/Feira',                   'Alimentação/Feira, Açougue e Hortifrúti'),
  ('Alimentação/Hortifruti',              'Alimentação/Feira, Açougue e Hortifrúti'),
  ('Alimentação/Mercado',                 'Alimentação/Supermercado e Mercearia'),
  ('Alimentação/Padaria',                 'Alimentação/Padaria, Lanches e Cafeterias'),
  ('Alimentação/Peixaria',                'Alimentação/Feira, Açougue e Hortifrúti'),
  ('Alimentação/Restaurante',             'Alimentação/Restaurantes'),
  -- Aluguel recebido (raiz solta)
  ('Aluguel recebido',                    'Receitas/Aluguel Recebido'),
  -- Aquisição
  ('Aquisição',                           'Compras e Cuidados Pessoais/Outros'),
  ('Aquisição/eletro/eletronicos',        'Compras e Cuidados Pessoais/Eletrônicos e Gadgets'),
  ('Aquisição/imovel',                    'Moradia/Outros'),
  ('Aquisição/malas/mochilas',            'Compras e Cuidados Pessoais/Acessórios e Relógios'),
  ('Aquisição/utensilios',                'Compras e Cuidados Pessoais/Móveis, Utilidades e Decoração'),
  ('Aquisição/veiculo',                   'Transporte/Outros'),
  -- Assinaturas
  ('Assinaturas',                         'Lazer e Estilo de Vida/Assinaturas e Streaming (Netflix, Spotify, Prime, etc.)'),
  ('Assinaturas/Armazenamento Nuvem',     'Lazer e Estilo de Vida/Assinaturas e Streaming (Netflix, Spotify, Prime, etc.)'),
  ('Assinaturas/Software',                'Lazer e Estilo de Vida/Assinaturas e Streaming (Netflix, Spotify, Prime, etc.)'),
  ('Assinaturas/Streaming',               'Lazer e Estilo de Vida/Assinaturas e Streaming (Netflix, Spotify, Prime, etc.)'),
  -- Despesas Pessoais
  ('Despesas Pessoais',                   'Compras e Cuidados Pessoais/Outros'),
  ('Despesas Pessoais/Acessórios',        'Compras e Cuidados Pessoais/Acessórios e Relógios'),
  ('Despesas Pessoais/Barbeiro',          'Compras e Cuidados Pessoais/Salão de Beleza, Barbearia e Estética'),
  ('Despesas Pessoais/Calçados',          'Compras e Cuidados Pessoais/Vestuário e Calçados'),
  ('Despesas Pessoais/Costureira',        'Compras e Cuidados Pessoais/Vestuário e Calçados'),
  ('Despesas Pessoais/Cursos',            'Educação e Desenvolvimento/Cursos Livres e Especializações'),
  ('Despesas Pessoais/Estética',          'Compras e Cuidados Pessoais/Salão de Beleza, Barbearia e Estética'),
  ('Despesas Pessoais/Exoterismo',        'Compras e Cuidados Pessoais/Outros'),
  ('Despesas Pessoais/Lavanderia',        'Compras e Cuidados Pessoais/Outros'),
  ('Despesas Pessoais/Lotérica',          'Lazer e Estilo de Vida/Hobbies e Jogos'),
  ('Despesas Pessoais/Maquiagem',         'Compras e Cuidados Pessoais/Cosméticos e Perfumaria'),
  ('Despesas Pessoais/Massagem',          'Compras e Cuidados Pessoais/Salão de Beleza, Barbearia e Estética'),
  ('Despesas Pessoais/Outros',            'Compras e Cuidados Pessoais/Outros'),
  ('Despesas Pessoais/Pagamentos de fatura', 'Serviços Financeiros e Obrigações/Outros'),
  ('Despesas Pessoais/Perfumaria',        'Compras e Cuidados Pessoais/Cosméticos e Perfumaria'),
  ('Despesas Pessoais/Podólogo',          'Compras e Cuidados Pessoais/Salão de Beleza, Barbearia e Estética'),
  ('Despesas Pessoais/Presentes',         'Compras e Cuidados Pessoais/Presentes e Doações'),
  ('Despesas Pessoais/Salão',             'Compras e Cuidados Pessoais/Salão de Beleza, Barbearia e Estética'),
  ('Despesas Pessoais/Sapataria',         'Compras e Cuidados Pessoais/Vestuário e Calçados'),
  ('Despesas Pessoais/Vestuário',         'Compras e Cuidados Pessoais/Vestuário e Calçados'),
  ('Despesas Pessoais/Óculos',            'Compras e Cuidados Pessoais/Acessórios e Relógios'),
  -- Educação
  ('Educação',                            'Educação e Desenvolvimento/Outros'),
  ('Educação/Inglês',                     'Educação e Desenvolvimento/Idiomas'),
  ('Educação/Libras',                     'Educação e Desenvolvimento/Cursos Livres e Especializações'),
  ('Educação/Numerologia',                'Educação e Desenvolvimento/Cursos Livres e Especializações'),
  -- Habitação
  ('Habitação',                           'Moradia/Outros'),
  ('Habitação/Chaveiro',                  'Moradia/Manutenção e Reparos Residenciais'),
  ('Habitação/Colaboradora',              'Moradia/Serviços Domésticos (Diarista / Faxina)'),
  ('Habitação/Decoração/Artesanato',      'Compras e Cuidados Pessoais/Móveis, Utilidades e Decoração'),
  ('Habitação/Floricultura',              'Compras e Cuidados Pessoais/Móveis, Utilidades e Decoração'),
  ('Habitação/Gás',                       'Moradia/Gás'),
  ('Habitação/Internet/Telefone',         'Moradia/Internet e TV a Cabo'),
  ('Habitação/Jardineiro',                'Moradia/Manutenção e Reparos Residenciais'),
  ('Habitação/Luz',                       'Moradia/Energia Elétrica'),
  ('Habitação/Manutenção',                'Moradia/Manutenção e Reparos Residenciais'),
  ('Habitação/Materiais Obra - Aldeia',   'Moradia/Manutenção e Reparos Residenciais'),
  ('Habitação/Materiais Obra - Estevão',  'Moradia/Manutenção e Reparos Residenciais'),
  ('Habitação/Mão de Obra - Aldeia',      'Moradia/Manutenção e Reparos Residenciais'),
  ('Habitação/Mão de obra - Estevão',     'Moradia/Manutenção e Reparos Residenciais'),
  ('Habitação/Roupas de Cama, mesa e banho', 'Compras e Cuidados Pessoais/Móveis, Utilidades e Decoração'),
  ('Habitação/Utensilios diversos',       'Compras e Cuidados Pessoais/Móveis, Utilidades e Decoração'),
  ('Habitação/Água',                      'Moradia/Água e Saneamento'),
  -- Investimento
  ('Investimento',                        'Investimentos e Acúmulo/Aportes em Renda Fixa / Variável'),
  ('Investimento/Bradesco',               'Investimentos e Acúmulo/Aportes em Renda Fixa / Variável'),
  ('Investimento/Itaú',                   'Investimentos e Acúmulo/Aportes em Renda Fixa / Variável'),
  ('Investimento/OKX',                    'Investimentos e Acúmulo/Aportes em Renda Fixa / Variável'),
  ('Investimento/Wise',                   'Investimentos e Acúmulo/Aportes em Renda Fixa / Variável'),
  ('Investimento/XP',                     'Investimentos e Acúmulo/Aportes em Renda Fixa / Variável'),
  -- Lazer
  ('Lazer',                               'Lazer e Estilo de Vida/Outros'),
  ('Lazer/Aluguel Carro',                 'Transporte/Outros'),
  ('Lazer/Basquete',                      'Saúde e Bem-Estar/Academia, Esportes e Personal Trainer'),
  ('Lazer/Café/Lanches',                  'Alimentação/Padaria, Lanches e Cafeterias'),
  ('Lazer/Cinema',                        'Lazer e Estilo de Vida/Cinema, Teatro, Shows e Eventos'),
  ('Lazer/Compra moeda estrangeira',      'Serviços Financeiros e Obrigações/IOF e Taxas de Câmbio'),
  ('Lazer/Eventos',                       'Lazer e Estilo de Vida/Cinema, Teatro, Shows e Eventos'),
  ('Lazer/Expedição',                     'Lazer e Estilo de Vida/Viagens: Passeios e Ingressos'),
  ('Lazer/Fotos Passaporte',              'Lazer e Estilo de Vida/Outros'),
  ('Lazer/Happy Hour',                    'Lazer e Estilo de Vida/Bares, Baladas e Vida Noturna'),
  ('Lazer/Hotel',                         'Lazer e Estilo de Vida/Viagens: Hospedagem (Hotel, Airbnb)'),
  ('Lazer/Lembranças',                    'Compras e Cuidados Pessoais/Presentes e Doações'),
  ('Lazer/Milhas',                        'Investimentos e Acúmulo/Compra de Pontos ou Milhas Aéreas'),
  ('Lazer/Museu',                         'Lazer e Estilo de Vida/Cinema, Teatro, Shows e Eventos'),
  ('Lazer/Outros',                        'Lazer e Estilo de Vida/Outros'),
  ('Lazer/Pacote de Viagem',              'Lazer e Estilo de Vida/Viagens: Passagens Aéreas e Rodoviárias'),
  ('Lazer/Passagem avião',                'Lazer e Estilo de Vida/Viagens: Passagens Aéreas e Rodoviárias'),
  ('Lazer/Passagem barco',                'Lazer e Estilo de Vida/Viagens: Passagens Aéreas e Rodoviárias'),
  ('Lazer/Passagem cruzeiro',             'Lazer e Estilo de Vida/Viagens: Passagens Aéreas e Rodoviárias'),
  ('Lazer/Passagem ônibus',               'Lazer e Estilo de Vida/Viagens: Passagens Aéreas e Rodoviárias'),
  ('Lazer/Passeio',                       'Lazer e Estilo de Vida/Viagens: Passeios e Ingressos'),
  ('Lazer/Pizza',                         'Alimentação/Restaurantes'),
  ('Lazer/Renovação de Passaporte',       'Lazer e Estilo de Vida/Outros'),
  ('Lazer/Restaurante',                   'Alimentação/Restaurantes'),
  ('Lazer/Seguro viagem',                 'Serviços Financeiros e Obrigações/Seguros (Vida, Residencial, Celular)'),
  ('Lazer/Show',                          'Lazer e Estilo de Vida/Cinema, Teatro, Shows e Eventos'),
  ('Lazer/Taxa viagem',                   'Lazer e Estilo de Vida/Outros'),
  ('Lazer/Taxi/Uber',                     'Transporte/Aplicativos de Mobilidade (Uber, 99)'),
  ('Lazer/Teatro',                        'Lazer e Estilo de Vida/Cinema, Teatro, Shows e Eventos'),
  ('Lazer/VISTO/ESTA',                    'Lazer e Estilo de Vida/Outros'),
  -- Material de Escritório
  ('Material de Escritório',              'Educação e Desenvolvimento/Material Escolar / Escritório'),
  ('Material de Escritório/Encadernação', 'Educação e Desenvolvimento/Material Escolar / Escritório'),
  ('Material de Escritório/Papelaria',    'Educação e Desenvolvimento/Material Escolar / Escritório'),
  ('Material de Escritório/Xerox',        'Educação e Desenvolvimento/Material Escolar / Escritório'),
  -- Outras despesas
  ('Outras despesas',                     'Serviços Financeiros e Obrigações/Outros'),
  ('Outras despesas/Advogado',            'Serviços Financeiros e Obrigações/Contabilidade e Serviços Jurídicos'),
  ('Outras despesas/Contador',            'Serviços Financeiros e Obrigações/Contabilidade e Serviços Jurídicos'),
  ('Outras despesas/Doação',              'Compras e Cuidados Pessoais/Presentes e Doações'),
  ('Outras despesas/Gorjeta',             'Compras e Cuidados Pessoais/Presentes e Doações'),
  ('Outras despesas/IMPOSTO DE RENDA - GPS', 'Serviços Financeiros e Obrigações/Imposto de Renda (DARF / Carnê-Leão)'),
  ('Outras despesas/INSS',                'Serviços Financeiros e Obrigações/Outros'),
  ('Outras despesas/Loterica',            'Lazer e Estilo de Vida/Hobbies e Jogos'),
  ('Outras despesas/Previdência Privada', 'Investimentos e Acúmulo/Previdência Privada'),
  ('Outras despesas/Rifa',                'Lazer e Estilo de Vida/Hobbies e Jogos'),
  ('Outras despesas/Sinagoga',            'Compras e Cuidados Pessoais/Presentes e Doações'),
  ('Outras despesas/Taxa bancaria',       'Serviços Financeiros e Obrigações/Tarifas Bancárias e TED/DOC'),
  -- Outras receitas
  ('Outras receitas',                     'Receitas/Outras Receitas'),
  ('Outras receitas/Aluguel recebido',    'Receitas/Aluguel Recebido'),
  ('Outras receitas/Devolução de Empréstimo', 'Receitas/Reembolsos e Devoluções'),
  -- Saúde
  ('Saúde',                               'Saúde e Bem-Estar/Outros'),
  ('Saúde/Consulta',                      'Saúde e Bem-Estar/Consultas Médicas'),
  ('Saúde/Convênio',                      'Saúde e Bem-Estar/Plano de Saúde e Odontológico'),
  ('Saúde/Dentista',                      'Saúde e Bem-Estar/Dentista'),
  ('Saúde/Exame',                         'Saúde e Bem-Estar/Exames Laboratoriais e de Imagem'),
  ('Saúde/Farmácia',                      'Saúde e Bem-Estar/Farmácia e Medicamentos'),
  ('Saúde/Fisioterapia',                  'Saúde e Bem-Estar/Outros'),
  ('Saúde/Hospital',                      'Saúde e Bem-Estar/Outros'),
  ('Saúde/Krav Maga',                     'Saúde e Bem-Estar/Academia, Esportes e Personal Trainer'),
  ('Saúde/Outros',                        'Saúde e Bem-Estar/Outros'),
  ('Saúde/Radiografia',                   'Saúde e Bem-Estar/Exames Laboratoriais e de Imagem'),
  ('Saúde/Terapia Beth',                  'Saúde e Bem-Estar/Terapia e Psicologia'),
  ('Saúde/Terapia Mi',                    'Saúde e Bem-Estar/Terapia e Psicologia'),
  -- Trabalho
  ('Trabalho',                            'Receitas/Outras Receitas'),
  ('Trabalho/Bonus',                      'Receitas/Bônus e PLR'),
  ('Trabalho/Férias / 13 salário',        'Receitas/13º e Férias'),
  ('Trabalho/PLR',                        'Receitas/Bônus e PLR'),
  ('Trabalho/Salário',                    'Receitas/Salário'),
  -- Transporte
  ('Transporte',                          'Transporte/Outros'),
  ('Transporte/Aluguel de carro',         'Transporte/Outros'),
  ('Transporte/Combustível',              'Transporte/Combustível'),
  ('Transporte/Condução',                 'Transporte/Transporte Público (Metrô, Ônibus, Trem)'),
  ('Transporte/Estacionamento',           'Transporte/Estacionamento e Zona Azul'),
  ('Transporte/Pedágio',                  'Transporte/Pedágio e Tags (Sem Parar, Veloe)'),
  ('Transporte/Renovação CNH',            'Transporte/IPVA, Licenciamento e Multas'),
  ('Transporte/Sem Parar',                'Transporte/Pedágio e Tags (Sem Parar, Veloe)'),
  ('Transporte/Uber/Taxi',                'Transporte/Aplicativos de Mobilidade (Uber, 99)'),
  ('Transporte/Zona Azul',                'Transporte/Estacionamento e Zona Azul'),
  -- Veículo
  ('Veículo',                             'Transporte/Outros'),
  ('Veículo/Bateria',                     'Transporte/Manutenção e Revisão Veicular'),
  ('Veículo/Borracharia',                 'Transporte/Manutenção e Revisão Veicular'),
  ('Veículo/DPVAT',                       'Transporte/IPVA, Licenciamento e Multas'),
  ('Veículo/Franquia',                    'Transporte/Seguro Auto'),
  ('Veículo/IPVA',                        'Transporte/IPVA, Licenciamento e Multas'),
  ('Veículo/Lavagem',                     'Transporte/Lavagem e Estética Automotiva'),
  ('Veículo/Licenciamento',               'Transporte/IPVA, Licenciamento e Multas'),
  ('Veículo/Manutenção',                  'Transporte/Manutenção e Revisão Veicular'),
  ('Veículo/Mecânico',                    'Transporte/Manutenção e Revisão Veicular'),
  ('Veículo/Multa',                       'Transporte/IPVA, Licenciamento e Multas'),
  ('Veículo/Peças',                       'Transporte/Manutenção e Revisão Veicular'),
  ('Veículo/Seguro',                      'Transporte/Seguro Auto'),
  ('Veículo/Transferência',               'Transporte/IPVA, Licenciamento e Multas'),
  ('Veículo/Vistoria',                    'Transporte/Manutenção e Revisão Veicular'),
  ('Veículo/Óleo',                        'Transporte/Manutenção e Revisão Veicular');

-- Resolve o caminho de cada categoria antiga para o id da folha nova.
CREATE TEMP TABLE old_to_new ON COMMIT DROP AS
SELECT c.id AS old_id,
       CASE WHEN p.id IS NULL THEN c.name ELSE p.name || '/' || c.name END AS old_path,
       c.level AS old_level,
       n.id AS new_id
FROM "Category" c
LEFT JOIN "Category" p ON p.id = c."parentId"
LEFT JOIN cat_map m
  ON m.old_path = CASE WHEN p.id IS NULL THEN c.name ELSE p.name || '/' || c.name END
LEFT JOIN new_cat n ON n.key = m.new_key;

-- Aborta se alguma categoria antiga não tiver destino, ou se o mapa citar caminho inexistente.
DO $$
DECLARE
  unmapped text;
  stale    text;
BEGIN
  SELECT string_agg(old_path, ', ') INTO unmapped FROM old_to_new WHERE new_id IS NULL;
  IF unmapped IS NOT NULL THEN
    RAISE EXCEPTION 'Categorias sem mapeamento: %', unmapped;
  END IF;

  SELECT string_agg(m.old_path, ', ') INTO stale
  FROM cat_map m LEFT JOIN old_to_new o ON o.old_path = m.old_path
  WHERE o.old_id IS NULL;
  IF stale IS NOT NULL THEN
    RAISE NOTICE 'Caminhos do mapa que não existem mais no banco (ignorados): %', stale;
  END IF;

  IF EXISTS (SELECT 1 FROM old_to_new WHERE old_level > 1) THEN
    RAISE EXCEPTION 'Há categorias com mais de 2 níveis; o mapa só cobre Raiz/Filha.';
  END IF;
END $$;

-- 3. Cria a árvore nova ----------------------------------------------------------
-- Renomeia as raízes antigas para liberar os nomes no índice único de raízes.
UPDATE "Category" SET name = '__old__ ' || name WHERE "parentId" IS NULL;

INSERT INTO "Category" (id, name, "parentId", level)
SELECT id, name, NULL, 0 FROM new_cat WHERE parent_key IS NULL;

INSERT INTO "Category" (id, name, "parentId", level)
SELECT n.id, n.name, p.id, 1
FROM new_cat n JOIN new_cat p ON p.key = n.parent_key;

-- 4. Move as referências ---------------------------------------------------------
UPDATE "Transaction" t SET "categoryId" = o.new_id
FROM old_to_new o WHERE t."categoryId" = o.old_id;

UPDATE "CreditCardPurchase" t SET "categoryId" = o.new_id
FROM old_to_new o WHERE t."categoryId" = o.old_id;

UPDATE "CreditCardRefund" t SET "categoryId" = o.new_id
FROM old_to_new o WHERE t."categoryId" = o.old_id;

UPDATE "RecurringTransaction" t SET "categoryId" = o.new_id
FROM old_to_new o WHERE t."categoryId" = o.old_id;

UPDATE "MerchantCategoryHistory" t SET "categoryId" = o.new_id
FROM old_to_new o WHERE t."categoryId" = o.old_id;

UPDATE "PendingTransaction" t SET "suggestedCategoryId" = o.new_id
FROM old_to_new o WHERE t."suggestedCategoryId" = o.old_id;

-- 5. Apaga as categorias antigas (filhas antes das raízes) ------------------------
DELETE FROM "Category" WHERE id IN (SELECT old_id FROM old_to_new WHERE old_level = 1);
DELETE FROM "Category" WHERE id IN (SELECT old_id FROM old_to_new WHERE old_level = 0);

-- 6. Conferência -----------------------------------------------------------------
-- Uso por grupo novo (lançamentos + compras de cartão).
SELECT g.name AS grupo,
       count(DISTINCT t.id)  AS lancamentos,
       count(DISTINCT cp.id) AS compras_cartao
FROM "Category" g
JOIN "Category" f ON f."parentId" = g.id
LEFT JOIN "Transaction" t ON t."categoryId" = f.id
LEFT JOIN "CreditCardPurchase" cp ON cp."categoryId" = f.id
WHERE g."parentId" IS NULL
GROUP BY g.name
ORDER BY g.name;

-- Deve voltar 0: nenhuma referência apontando para um grupo (não-folha).
SELECT
  (SELECT count(*) FROM "Transaction"          WHERE "categoryId" IN (SELECT id FROM "Category" WHERE "parentId" IS NULL)) +
  (SELECT count(*) FROM "CreditCardPurchase"   WHERE "categoryId" IN (SELECT id FROM "Category" WHERE "parentId" IS NULL)) +
  (SELECT count(*) FROM "CreditCardRefund"     WHERE "categoryId" IN (SELECT id FROM "Category" WHERE "parentId" IS NULL)) +
  (SELECT count(*) FROM "RecurringTransaction" WHERE "categoryId" IN (SELECT id FROM "Category" WHERE "parentId" IS NULL))
  AS refs_em_grupo;

-- Deve voltar 0: nenhuma categoria antiga sobrou.
SELECT count(*) AS antigas_restantes FROM "Category" WHERE left(name, 8) = '__old__ ';

-- Total esperado: 10 grupos + 80 folhas = 90.
SELECT count(*) AS total_categorias FROM "Category";

-- Confira os números acima e então rode:  COMMIT;   (ou ROLLBACK;)
