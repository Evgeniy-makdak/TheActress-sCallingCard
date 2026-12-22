import styles from "./styles/ResumePage.module.css";
import resumeImage from "../../assets/images/resume.jpg";
import { useLanguage, translations } from "../../context/LanguageContext";

const ResumePage = () => {
  const { language } = useLanguage();
  const t = translations[language].resumePage;
  return (
    <div className={styles["page"]}>
      <p className={styles["pages-content"]}>
        <div className={styles.articleBorder}>
          <article className={styles.article}>
            {t.education} <br />
            <a
              href="https://rahmaninovschool.spb.ru"
              target="_blank"
              rel="noopener noreferrer"
            >
              СПб ГБУ ДО "Санкт-Петербургская детская школа искусств им.
              С.В.Рахманинова"
            </a>{" "}
            <br /> {t.years}
            <br /> {t.theaterDept}
          </article>
        </div>
        <div className={styles.articleBorder}>
          <article className={styles.article}>
            {t.education} <br />
            <a
              href="https://spbdshi3.ru/"
              target="_blank"
              rel="noopener noreferrer"
            >
              СПб ГБУ ДО "Санкт-Петербургская детская школа искусств N 3"
            </a>{" "}
            <br /> {t.untilNow}
            <br /> {t.theaterDept}
          </article>
        </div>
        <div className={styles.articleBorder}>
          <article className={styles.article}>
            {t.education} <br />
            {t.partAcademyLead}{" "}
            <a
              href="https://partacademy.ru/courses/acting/start"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.partAcademyName}
            </a>
            .
          </article>
        </div>
      </p>
      <img
        src={resumeImage}
        alt={translations[language].alt}
        className={styles.image}
      />
    </div>
  );
};

export default ResumePage;
