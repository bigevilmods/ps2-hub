const languages = {pt:'Português',en:'English',es:'Español',fr:'Français',ar:'العربية'}
const translations=new Map()
// One row per text: pt|en|es|fr|ar. The Portuguese text is the key.
function addTranslations(table){
 for(const row of table.trim().split('\n')){
  const values=row.trim().split('|')
  translations.set(values[0],values)
 }
}
addTranslations(`
Sistema|System|Sistema|Système|النظام
Idioma|Language|Idioma|Langue|اللغة
Início|Home|Inicio|Accueil|الرئيسية
Mods|Mods|Mods|Mods|التعديلات
Ferramentas|Tools|Herramientas|Outils|الأدوات
Recursos|Resources|Recursos|Ressources|الموارد
Tutoriais|Tutorials|Tutoriales|Tutoriels|الدروس
Comunidade|Community|Comunidad|Communauté|المجتمع
Favoritos|Favorites|Favoritos|Favoris|المفضلة
Meus Downloads|My downloads|Mis descargas|Mes téléchargements|تنزيلاتي
Texturas|Textures|Texturas|Textures|الخامات
Recomps|Recomps|Recomps|Recomps|إعادة التجميع
Scripts|Scripts|Scripts|Scripts|نصوص برمجية
Código|Code|Código|Code|البرمجة
Modelos|Models|Modelos|Modèles|النماذج
Áudio|Audio|Audio|Audio|الصوت
Jogos|Games|Juegos|Jeux|الألعاب
HD/Remaster|HD/Remaster|HD/Remáster|HD/Remaster|دقة عالية
Dev/Extração|Dev/Extraction|Desarrollo|Développement|تطوير واستخراج
Recompilação|Recompilation|Recompilación|Recompilation|إعادة الترجمة
3D|3D|3D|3D|ثلاثية الأبعاد
Trilhas/FX|Music/FX|Música/FX|Musique/FX|موسيقى ومؤثرات
Buscar mods, ferramentas, texturas...|Search mods, tools, textures...|Buscar mods, herramientas, texturas...|Rechercher des mods, outils, textures…|ابحث عن تعديلات وأدوات وخامات…
Publicar|Publish|Publicar|Publier|نشر
Entrar|Sign in|Iniciar sesión|Connexion|تسجيل الدخول
Minha conta|My account|Mi cuenta|Mon compte|حسابي
Atualizar|Refresh|Actualizar|Actualiser|تحديث
Ver detalhes|View details|Ver detalles|Voir les détails|عرض التفاصيل
Categorias|Categories|Categorías|Catégories|الفئات
Últimos envios|Latest uploads|Últimos envíos|Derniers ajouts|أحدث الملفات
Ver todos|View all|Ver todos|Tout voir|عرض الكل
Destaque da semana|Weekly pick|Destacado de la semana|Sélection de la semaine|اختيار الأسبوع
Na comunidade|In the community|En la comunidad|Dans la communauté|في المجتمع
Mais baixados|Most downloaded|Más descargados|Les plus téléchargés|الأكثر تنزيلاً
Resultados da busca|Search results|Resultados de búsqueda|Résultats de recherche|نتائج البحث
Nenhum item encontrado.|No items found.|No se encontraron elementos.|Aucun résultat.|لم يتم العثور على نتائج.
Voltar ao início|Back home|Volver al inicio|Retour à l’accueil|العودة للرئيسية
O catálogo está vazio. Publique o primeiro projeto!|The catalog is empty. Publish the first project!|El catálogo está vacío. ¡Publica el primer proyecto!|Le catalogue est vide. Publiez le premier projet !|الكتالوج فارغ. انشر أول مشروع!
Confira a URL e a chave sb_publishable_.|Check the URL and sb_publishable_ key.|Verifica la URL y la clave sb_publishable_.|Vérifiez l’URL et la clé sb_publishable_.|تحقق من الرابط والمفتاح sb_publishable_.
Abra o aplicativo Windows para conectar.|Open the Windows app to connect.|Abre la aplicación de Windows para conectarte.|Ouvrez l’application Windows pour vous connecter.|افتح تطبيق Windows للاتصال.
Remover dos favoritos|Remove from favorites|Quitar de favoritos|Retirer des favoris|إزالة من المفضلة
Favoritar|Add to favorites|Añadir a favoritos|Ajouter aux favoris|إضافة إلى المفضلة
Baixar|Download|Descargar|Télécharger|تنزيل
Salvo em|Saved to|Guardado en|Enregistré dans|تم الحفظ في
Sair|Sign out|Cerrar sesión|Déconnexion|تسجيل الخروج
E-mail|Email|Correo electrónico|E-mail|البريد الإلكتروني
Senha|Password|Contraseña|Mot de passe|كلمة المرور
Criar conta|Create account|Crear cuenta|Créer un compte|إنشاء حساب
Publicar projeto|Publish project|Publicar proyecto|Publier un projet|نشر مشروع
Nome do projeto|Project name|Nombre del proyecto|Nom du projet|اسم المشروع
Descrição e instruções de instalação|Description and installation instructions|Descripción e instrucciones de instalación|Description et instructions d’installation|الوصف وتعليمات التثبيت
Reiniciar para atualizar|Restart to update|Reiniciar para actualizar|Redémarrer pour mettre à jour|أعد التشغيل للتحديث
Atualização instalada. Reinicie o PS2 HUB para usar a versão|Update installed. Restart PS2 HUB to use version|Actualización instalada. Reinicia PS2 HUB para usar la versión|Mise à jour installée. Redémarrez PS2 HUB pour utiliser la version|تم تثبيت التحديث. أعد تشغيل PS2 HUB لاستخدام الإصدار
Não foi possível instalar a atualização. Baixe a nova versão no GitHub.|Could not install the update. Download the new version from GitHub.|No se pudo instalar la actualización. Descarga la nueva versión en GitHub.|Impossible d’installer la mise à jour. Téléchargez la nouvelle version sur GitHub.|تعذر تثبيت التحديث. نزّل الإصدار الجديد من GitHub.
Baixar programa executável?|Download executable program?|¿Descargar programa ejecutable?|Télécharger un programme exécutable ?|تنزيل برنامج تنفيذي؟
Este arquivo .exe pode alterar seu computador. O PS2 HUB não verifica vírus. Baixe apenas se confiar no autor.|This .exe file can change your computer. PS2 HUB does not scan for viruses. Download it only if you trust the author.|Este archivo .exe puede modificar tu equipo. PS2 HUB no busca virus. Descárgalo solo si confías en el autor.|Ce fichier .exe peut modifier votre ordinateur. PS2 HUB ne recherche pas les virus. Téléchargez-le seulement si vous faites confiance à l’auteur.|يمكن لملف .exe هذا تغيير جهازك. لا يفحص PS2 HUB الفيروسات. نزّله فقط إذا كنت تثق بالناشر.
Arquivo público · EXE, ZIP, RAR, 7Z, PDF ou TXT até 50 MB|Public file · EXE, ZIP, RAR, 7Z, PDF or TXT up to 50 MB|Archivo público · EXE, ZIP, RAR, 7Z, PDF o TXT hasta 50 MB|Fichier public · EXE, ZIP, RAR, 7Z, PDF ou TXT, 50 Mo maximum|ملف عام · EXE, ZIP أو RAR أو 7Z أو PDF أو TXT حتى 50 ميغابايت
Confira o título, a descrição, o tamanho e a extensão.|Check the title, description, size and extension.|Revisa el título, la descripción, el tamaño y la extensión.|Vérifiez le titre, la description, la taille et l’extension.|تحقق من العنوان والوصف والحجم والامتداد.
Projeto publicado!|Project published!|¡Proyecto publicado!|Projet publié !|تم نشر المشروع!
Erro|Error|Error|Erreur|خطأ
Pack de texturas em alta definição para PS2 com melhor qualidade visual.|High-definition textures for sharper PS2 graphics.|Texturas en alta definición para mejorar los gráficos de PS2.|Textures haute définition pour améliorer les graphismes PS2.|خامات عالية الدقة لتحسين رسومات PS2.
Melhorias visuais, texturas e ajustes de desempenho.|Visual improvements, textures and performance tweaks.|Mejoras visuales, texturas y ajustes de rendimiento.|Améliorations visuelles, textures et optimisation des performances.|تحسينات بصرية وخامات وتعديلات للأداء.
Exemplo de conteúdo do catálogo PS2 HUB.|Sample content from the PS2 HUB catalog.|Ejemplo del catálogo de PS2 HUB.|Exemple du catalogue PS2 HUB.|مثال من كتالوج PS2 HUB.
Plugin de Depuração PS2|PS2 Debugging Plugin|Plugin de depuración PS2|Extension de débogage PS2|إضافة تصحيح أخطاء PS2
Resident Evil 4 Texturas HD|Resident Evil 4 HD Textures|Resident Evil 4 Texturas HD|Resident Evil 4 Textures HD|Resident Evil 4 خامات عالية الدقة
Arquivo inválido|Invalid file|Archivo no válido|Fichier invalide|ملف غير صالح
Arquivo muito grande|File too large|Archivo demasiado grande|Fichier trop volumineux|الملف كبير جدًا
Confira a configuração do catálogo.|Check the catalog configuration.|Revisa la configuración del catálogo.|Vérifiez la configuration du catalogue.|تحقق من إعدادات الكتالوج.
Reenviar confirmação|Resend confirmation|Reenviar confirmación|Renvoyer la confirmation|إعادة إرسال التأكيد
Abra o link neste computador em até 30 minutos, com o PS2 HUB aberto. Depois, volte e clique em Entrar.|Open the link on this computer within 30 minutes with PS2 HUB running. Then return and sign in.|Abre el enlace en este equipo en 30 minutos con PS2 HUB abierto. Después vuelve e inicia sesión.|Ouvrez le lien sur cet ordinateur dans les 30 minutes en gardant PS2 HUB ouvert. Revenez ensuite vous connecter.|افتح الرابط على هذا الجهاز خلال 30 دقيقة مع إبقاء التطبيق مفتوحًا ثم عد لتسجيل الدخول.
A porta 3000 está ocupada. Feche o aplicativo que a utiliza e tente novamente.|Port 3000 is busy. Close the app using it and retry.|El puerto 3000 está ocupado. Cierra la aplicación que lo usa e inténtalo de nuevo.|Le port 3000 est occupé. Fermez l’application qui l’utilise et réessayez.|المنفذ 3000 مشغول. أغلق التطبيق الذي يستخدمه وأعد المحاولة.
Informe seu e-mail.|Enter your email.|Introduce tu correo.|Saisissez votre adresse e-mail.|أدخل بريدك الإلكتروني.
Se você já confirmou o e-mail, clique em Entrar com a senha original. Repetir o cadastro não altera a senha nem envia outra confirmação.|If already confirmed, sign in with your original password. Signing up again does not change it or send another confirmation.|Si ya confirmaste el correo, inicia sesión con la contraseña original. Registrarte de nuevo no cambia la contraseña ni envía otra confirmación.|Si votre adresse est déjà confirmée, connectez-vous avec le mot de passe initial. Une nouvelle inscription ne le modifie pas et ne renvoie pas de confirmation.|إذا أكدت بريدك مسبقًا، سجّل الدخول بكلمة المرور الأصلية. تكرار التسجيل لا يغيرها ولا يرسل تأكيدًا جديدًا.
Se a confirmação estiver pendente, confira sua caixa de entrada e o spam.|If confirmation is pending, check your inbox and spam.|Si falta confirmar, revisa tu bandeja de entrada y el correo no deseado.|Si la confirmation est en attente, vérifiez votre boîte de réception et les indésirables.|إذا كان التأكيد معلقًا، تحقق من البريد الوارد والرسائل غير المرغوب فيها.
Conectando…|Connecting…|Conectando…|Connexion…|جارٍ الاتصال…
Sem conexão|Offline|Sin conexión|Hors connexion|غير متصل
`)
const t=s=>translations.get(s)?.[Object.keys(languages).indexOf(lang)]??s
let systemLocale=window.navigator?.language||'en',lang
function chooseLanguage(choice){
 const base=systemLocale.toLowerCase().split(/[-_]/)[0]
 lang=Object.hasOwn(languages,choice)?choice:Object.hasOwn(languages,base)?base:'en'
 document.documentElement.lang=lang
 document.documentElement.dir=lang==='ar'?'rtl':'ltr'
 const picker=$('#language')
 picker.innerHTML='<option value="auto">'+t('Sistema')+' · '+languages[Object.hasOwn(languages,base)?base:'en']+'</option>'+Object.entries(languages).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')
 picker.value=Object.hasOwn(languages,choice)?choice:'auto'
 picker.setAttribute('aria-label',t('Idioma'))
 picker.onchange=()=>{localStorage.language=picker.value;chooseLanguage(picker.value);render()}

 $('input').placeholder=t('Buscar mods, ferramentas, texturas...')
 $('input').setAttribute('aria-label',$('input').placeholder)
 $('#publish').textContent='＋ '+t('Publicar')
}
